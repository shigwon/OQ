import os
import json
import asyncio
from concurrent.futures import ThreadPoolExecutor
from aiokafka import AIOKafkaConsumer, AIOKafkaProducer
from dotenv import load_dotenv
from clothing_recommendation_agent import ClothingRecommendationAgent
from database_manager import DatabaseManager
import logging

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class AIKafkaConsumer:
    def __init__(self):
        self.kafka_bootstrap_servers = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
        self.request_topic = os.getenv("KAFKA_REQUEST_TOPIC", "ai-request")
        self.response_topic = os.getenv("KAFKA_RESPONSE_TOPIC", "ai-response")
        self.consumer_group = os.getenv("KAFKA_CONSUMER_GROUP", "ai-agent-group")

        self.consumer = None
        self.producer = None
        self.agent_instances = {}
        self.processing_tasks = set()
        self.max_concurrent_requests = int(os.getenv("MAX_CONCURRENT_REQUESTS", "10"))
        self.executor = ThreadPoolExecutor(max_workers=self.max_concurrent_requests)

    async def start(self):
        self.consumer = AIOKafkaConsumer(
            self.request_topic,
            bootstrap_servers=self.kafka_bootstrap_servers,
            group_id=self.consumer_group,
            value_deserializer=lambda m: json.loads(m.decode('utf-8')),
            auto_offset_reset='latest',
            enable_auto_commit=True
        )

        self.producer = AIOKafkaProducer(
            bootstrap_servers=self.kafka_bootstrap_servers,
            value_serializer=lambda v: json.dumps(v, ensure_ascii=False).encode('utf-8')
        )

        await self.consumer.start()
        await self.producer.start()

        logger.info(f"Kafka Consumer started - Topic: {self.request_topic}, Group: {self.consumer_group}")

    async def stop(self):
        if self.processing_tasks:
            await asyncio.gather(*self.processing_tasks, return_exceptions=True)

        if self.consumer:
            await self.consumer.stop()
        if self.producer:
            await self.producer.stop()

        self.executor.shutdown(wait=True)

    def get_agent(self, user_name: str, chat_session_id: int = None) -> ClothingRecommendationAgent:
        agent_key = f"{user_name}_{chat_session_id}" if chat_session_id else user_name

        if agent_key not in self.agent_instances:
            api_key = os.getenv("GMS_API_KEY")
            if not api_key:
                raise ValueError("GMS API key is not configured")

            agent = ClothingRecommendationAgent(api_key, user_name, chat_session_id)
            self.agent_instances[agent_key] = agent

        return self.agent_instances[agent_key]

    def get_user_name_by_id(self, user_id: int) -> str:
        db = DatabaseManager()
        try:
            if db.connect():
                query = "SELECT name FROM users WHERE user_id = %s"
                result = db.execute_query(query, (user_id,))
                if result and len(result) > 0:
                    return result[0]['name']
                else:
                    raise ValueError(f"User not found: user_id={user_id}")
            else:
                raise ValueError("Database connection failed")
        finally:
            db.disconnect()

    def run_agent_sync(self, agent, user_message):
        return agent.run(user_message)

    async def process_request(self, message_data: dict):
        correlation_id = message_data.get("correlationId")

        try:
            if "userId" in message_data:
                user_name = self.get_user_name_by_id(message_data["userId"])
                chat_session_id = message_data.get("sessionId")
                user_message = message_data["message"]
            else:
                user_name = message_data["user_name"]
                chat_session_id = message_data.get("chat_session_id")
                user_message = message_data["message"]

            logger.info(f"Processing request - CorrelationId: {correlation_id}, User: {user_name}")

            agent = self.get_agent(user_name, chat_session_id)

            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                self.executor,
                self.run_agent_sync,
                agent,
                user_message
            )

            from api_server import clean_text_for_encoding, parse_agent_response

            cleaned_response = clean_text_for_encoding(response)
            parsed_response = parse_agent_response(cleaned_response)
            # flag는 parse_agent_response에서 올바르게 설정되므로 덮어쓰지 않음
            parsed_response["message"] = user_message

            response_data = {
                "correlationId": correlation_id,
                "success": True,
                "message": "추천 완료",
                "data": parsed_response
            }

            await self.producer.send_and_wait(self.response_topic, response_data)
            logger.info(f"Response sent - CorrelationId: {correlation_id}")

        except Exception as e:
            logger.error(f"Error processing request - CorrelationId: {correlation_id}: {e}")

            error_response = {
                "correlationId": correlation_id,
                "success": False,
                "error": "추천 생성 실패",
                "detail": str(e)
            }

            await self.producer.send_and_wait(self.response_topic, error_response)

    async def consume(self):
        try:
            async for msg in self.consumer:
                message_data = msg.value
                logger.info(f"Received message from partition {msg.partition}: {message_data.get('correlationId')}")

                task = asyncio.create_task(self.process_request(message_data))
                self.processing_tasks.add(task)
                task.add_done_callback(self.processing_tasks.discard)

        except Exception as e:
            logger.error(f"Error in consume loop: {e}")


async def main():
    consumer = AIKafkaConsumer()

    try:
        await consumer.start()
        await consumer.consume()
    except KeyboardInterrupt:
        logger.info("Shutting down...")
    finally:
        await consumer.stop()


if __name__ == "__main__":
    asyncio.run(main())