import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'bigdata_service'))

from clothing_recommendation_agent import ClothingRecommendationAgent, AgentState
from data_integration_service import BigDataIntegrationService
import asyncio
import json
from typing import Dict, List

class BigDataClothingRecommendationAgent(ClothingRecommendationAgent):
    """빅데이터 연동 의류 추천 AI 에이전트"""

    def __init__(self, gms_api_key: str, user_name: str, hadoop_api_url: str = None):
        super().__init__(gms_api_key, user_name)
        self.hadoop_api_url = hadoop_api_url or "http://your-hadoop-ec2-ip:8080"
        self.bigdata_service = BigDataIntegrationService(
            hadoop_api_url=self.hadoop_api_url,
            current_service_url="http://localhost:8000"
        )
        self.bigdata_available = False

    async def initialize_bigdata_connection(self):
        """빅데이터 연결 초기화"""
        try:
            await self.bigdata_service.initialize()
            # 연결 테스트
            test_result = await self.bigdata_service.get_bigdata_recommendations(
                {'occasion': 'test'}, {'colors': ['test']}
            )
            self.bigdata_available = True
            print("빅데이터 연결 성공!")
        except Exception as e:
            print(f"빅데이터 연결 실패, 기본 모드로 작동: {e}")
            self.bigdata_available = False

    def generate_recommendations(self, state: AgentState) -> AgentState:
        """빅데이터 연동 추천 생성 (기존 메서드 오버라이드)"""
        try:
            # 빅데이터가 사용 가능한 경우 하이브리드 추천
            if self.bigdata_available:
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)

                tpo_info = state.get("identified_tpo", {})
                user_preferences = state.get("user_preferences", {})

                # 비동기 빅데이터 추천 호출
                bigdata_result = loop.run_until_complete(
                    self.bigdata_service.hybrid_recommendations(tpo_info, user_preferences)
                )

                loop.close()

                if bigdata_result.get('success', False):
                    recommendations = bigdata_result.get('recommendations', [])
                    if recommendations:
                        state["recommendations"] = recommendations
                        state["recommendation_source"] = "bigdata_hybrid"
                        print(f"빅데이터 추천 성공: {len(recommendations)}개 아이템")
                        return state

            # 빅데이터 실패 시 기존 AI 추천 로직 사용
            print("기본 AI 추천 로직 사용")
            return super().generate_recommendations(state)

        except Exception as e:
            print(f"빅데이터 추천 오류, 기본 로직 사용: {e}")
            return super().generate_recommendations(state)

    def format_response(self, state: AgentState) -> AgentState:
        """응답 포맷팅 (빅데이터 소스 정보 포함)"""
        recommendations = state["recommendations"]
        preferences = state["user_preferences"]
        tpo_analysis = state.get("tpo_analysis", {})
        feedback_constraints = state.get("feedback_constraints", {})
        recommendation_source = state.get("recommendation_source", "ai")

        # 간단한 응답 메시지
        if recommendation_source == "bigdata_hybrid":
            simple_response = "실제 패션 데이터를 기반으로 옷을 추천해드리겠습니다."
        else:
            simple_response = "옷을 추천해드리겠습니다."

        # 상황에 따른 간단한 멘트 추가
        if feedback_constraints:
            simple_response = "피드백을 반영해서 새로운 옷을 추천해드리겠습니다."

        # 상세 추천 정보를 숨김 처리하고 모달에서 표시
        detailed_response = self._create_detailed_response(
            recommendations, preferences, tpo_analysis,
            feedback_constraints, recommendation_source
        )

        state["messages"].append(AIMessage(content=detailed_response))
        return state

    def _create_detailed_response(self, recommendations: List[Dict], preferences: Dict,
                                  tpo_analysis: Dict, feedback_constraints: Dict,
                                  source: str) -> str:
        """상세 응답 생성"""

        # 데이터 소스 표시
        if source == "bigdata_hybrid":
            title = "**실제 패션 데이터 기반 맞춤 추천**"
            data_info = "✨ 하둡 빅데이터에서 수집된 실제 의류 정보를 기반으로 추천되었습니다."
        else:
            title = "**AI 기반 맞춤 추천**"
            data_info = "🤖 AI 분석을 통한 스타일 추천입니다."

        detailed_response = f"""
{title}

{data_info}

**TPO 분석 결과:**
- Time (시간): {tpo_analysis.get('time', 'N/A')}
- Place (장소): {tpo_analysis.get('place', 'N/A')}
- Occasion (상황): {tpo_analysis.get('occasion', 'N/A')}

**사용자 선호도:**
- 스타일: {preferences.get('style_preference', 'N/A')}
- 선호 색상: {', '.join(preferences.get('colors', []))}

**추천 코디:**

"""

        for i, rec in enumerate(recommendations, 1):
            detailed_response += f"""
**{i}. {rec['title']}**
{rec['description']}

**구성 아이템:**
"""
            for item in rec['items']:
                # 이미지 URL 정보가 있으면 표시
                image_info = f" [이미지: {item.get('image_url', '없음')}]" if item.get('image_url') else ""
                detailed_response += f"• {item['category']}: {item['item']} ({item['color']}, {item['material']}){image_info}\n"

            detailed_response += f"\n**스타일링 팁:** {rec['styling_tips']}\n"

            if rec.get('tpo_reason'):
                detailed_response += f"**TPO 적합성:** {rec['tpo_reason']}\n"

            # 데이터 소스 표시
            source_info = rec.get('source', 'unknown')
            if source_info == 'bigdata':
                detailed_response += f"**데이터 소스:** 실제 패션 빅데이터\n"
            elif source_info == 'ai':
                detailed_response += f"**데이터 소스:** AI 스타일 분석\n"

            detailed_response += "\n---\n"

        return detailed_response

    async def run_async(self, user_input: str) -> str:
        """비동기 실행 메서드"""
        try:
            # 빅데이터 연결 초기화 (최초 1회)
            if not hasattr(self, '_bigdata_initialized'):
                await self.initialize_bigdata_connection()
                self._bigdata_initialized = True

            # 기존 run 로직 실행
            result = self.run(user_input)
            return result

        except Exception as e:
            print(f"비동기 실행 오류: {e}")
            return self.run(user_input)  # 기본 동기 실행으로 폴백

    def __del__(self):
        """소멸자에서 리소스 정리"""
        try:
            if hasattr(self, 'bigdata_service'):
                loop = asyncio.new_event_loop()
                loop.run_until_complete(self.bigdata_service.close())
                loop.close()
        except:
            pass

# 기존 import 추가
from langchain.schema import AIMessage

# 웹 서비스와 연동하는 래퍼 클래스
class BigDataClothingWebService:
    """웹 서비스용 빅데이터 의류 추천 래퍼"""

    def __init__(self, gms_api_key: str, hadoop_api_url: str):
        self.gms_api_key = gms_api_key
        self.hadoop_api_url = hadoop_api_url
        self.agents = {}  # 사용자별 에이전트 캐시

    def get_agent(self, user_name: str) -> BigDataClothingRecommendationAgent:
        """사용자별 에이전트 가져오기 (캐싱)"""
        if user_name not in self.agents:
            self.agents[user_name] = BigDataClothingRecommendationAgent(
                gms_api_key=self.gms_api_key,
                user_name=user_name,
                hadoop_api_url=self.hadoop_api_url
            )
        return self.agents[user_name]

    async def get_recommendation(self, user_name: str, user_input: str) -> str:
        """사용자 추천 요청 처리"""
        try:
            agent = self.get_agent(user_name)
            result = await agent.run_async(user_input)
            return result
        except Exception as e:
            print(f"추천 처리 오류: {e}")
            return "죄송합니다. 현재 추천 서비스에 문제가 발생했습니다. 잠시 후 다시 시도해주세요."

# 테스트 및 사용 예시
async def test_bigdata_agent():
    """빅데이터 에이전트 테스트"""
    # 환경 변수에서 API 키 가져오기
    gms_api_key = os.getenv('OPENAI_API_KEY', 'your-openai-api-key')
    hadoop_api_url = "http://your-hadoop-ec2-ip:8080"

    # 웹 서비스 초기화
    web_service = BigDataClothingWebService(gms_api_key, hadoop_api_url)

    # 테스트 사용자 추천 요청
    test_input = "내일 저녁 레스토랑에서 데이트할 때 입을 옷 추천해줘"
    result = await web_service.get_recommendation("test_user", test_input)

    print("=== 빅데이터 연동 AI 추천 결과 ===")
    print(result)

if __name__ == "__main__":
    # 테스트 실행
    asyncio.run(test_bigdata_agent())