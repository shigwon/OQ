import os
import sys
import locale
import random

# UTF-8 인코딩 강제 설정
os.environ['PYTHONIOENCODING'] = 'utf-8'
if sys.platform.startswith('win'):
    try:
        locale.setlocale(locale.LC_ALL, 'ko_KR.UTF-8')
    except:
        try:
            locale.setlocale(locale.LC_ALL, 'Korean_Korea.UTF-8')
        except:
            pass

from typing import TypedDict, Annotated, List, Dict
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from openai import OpenAI
import json
from datetime import datetime
from dotenv import load_dotenv
from database_manager import DatabaseManager
from weather_service import WeatherService

load_dotenv()

class AgentState(TypedDict):
    messages: Annotated[List, "The list of messages"]
    user_info: Dict
    user_preferences: Dict
    weather_info: str
    style_category: str
    recommendations: List[Dict]
    conversation_history: List[Dict]
    recent_history: List[Dict]
    history_summary: str
    needs_clarification: bool
    clarification_questions: List[str]
    # TPO 관련 추가 필드
    tpo_analysis: Dict
    weather_requirements: Dict
    body_info: Dict
    style_features: str
    style_combinations: List[str]
    # 피드백 관련 추가 필드
    has_feedback: bool
    feedback_analysis: Dict
    feedback_constraints: Dict
    # 지역 정보 관련 필드
    needs_location_clarification: bool
    vague_location: str
    # 선택 대기 관련 필드
    waiting_for_selection: bool
    last_recommendations: List[Dict]
    has_selection: bool
    selected_recommendation: str
    # 추천 확인 관련 필드
    needs_confirmation: bool
    confirmation_message: str
    is_confirmed: bool

class ClothingRecommendationAgent:
    def __init__(self, gms_api_key: str, user_name: str, chat_session_id: int = None):
        self.client = OpenAI(
            api_key=gms_api_key,
            base_url="https://gms.ssafy.io/gmsapi/api.openai.com/v1"
        )
        self.db = DatabaseManager()
        self.weather_service = WeatherService()
        self.user_info = None
        self.conversation_history = []
        self.chat_session_id = chat_session_id
        self.workflow = self._create_workflow()
        self._cached_tpo = None  # TPO 정보 캐싱

        # TPO 테이블 초기화
        self.db.create_tpo_table()

        # 사용자 인증 및 대화 히스토리 로드
        if not self._authenticate_user(user_name):
            raise ValueError(f"사용자 '{user_name}'를 데이터베이스에서 찾을 수 없습니다.")

        # 대화 히스토리 로드
        self._load_conversation_history()

        # 사용자 스타일 선호도 및 전체 스타일 정보 로드
        self._load_style_information()

    def save_tpo_to_db(self, tpo_data: dict):
        """TPO 정보를 데이터베이스에 저장"""
        if self.user_info and self.chat_session_id:
            user_id = self.user_info['user_id']
            self.db.save_tpo_info(self.chat_session_id, user_id, tpo_data)
            self._cached_tpo = tpo_data.copy()  # 캐시 업데이트

    def load_tpo_from_db(self) -> dict:
        """데이터베이스에서 TPO 정보 조회 (캐싱 적용)"""
        if self._cached_tpo is not None:
            return self._cached_tpo.copy()

        if self.user_info and self.chat_session_id:
            user_id = self.user_info['user_id']
            tpo_data = self.db.get_tpo_info(self.chat_session_id, user_id)
            self._cached_tpo = tpo_data.copy() if tpo_data else {}
            return self._cached_tpo.copy()
        return {}

    def clean_text_for_encoding(self, text: str) -> str:
        """cp949 인코딩 에러를 방지하기 위해 텍스트를 정제"""
        import re

        if not isinstance(text, str):
            return str(text)

        # 모든 이모지와 특수 유니코드 문자를 제거 (한글, 영문, 숫자, 기본 특수문자만 유지)
        # 이모지 범위: 1F600-1F64F, 1F300-1F5FF, 1F680-1F6FF, 1F1E0-1F1FF, 2600-26FF, 2700-27BF
        text = re.sub(r'[\U0001F600-\U0001F64F\U0001F300-\U0001F5FF\U0001F680-\U0001F6FF\U0001F1E0-\U0001F1FF\u2600-\u26FF\u2700-\u27BF\u2B00-\u2BFF\u3000-\u303F]', '', text)

        # 추가적인 특수 유니코드 문자 제거
        text = re.sub(r'[^\w\s가-힣ㄱ-ㅎㅏ-ㅣ!@#$%^&*()_+={}\[\]:";\'<>?,./\\-]', '', text)

        # 경고 기호나 기타 특수 기호 제거
        text = re.sub(r'[⚠️❗❌✅⭐✨🌟💡🔥💎🎯]', '', text)

        # cp949에서 지원하지 않는 문자들을 안전하게 처리
        try:
            text.encode('cp949')
            return text.strip()
        except UnicodeEncodeError:
            # cp949로 인코딩할 수 없는 문자들을 제거
            clean_text = text.encode('cp949', 'ignore').decode('cp949')
            return clean_text.strip()

    def _authenticate_user(self, user_name: str) -> bool:
        """MySQL 데이터베이스에서 사용자 인증"""
        try:
            # 데이터베이스 연결
            if not self.db.connect():
                print("데이터베이스 연결 실패")
                return False

            # 사용자 정보 조회
            user_data = self.db.get_user_by_name(user_name)

            if user_data:
                # DB 컬럼명을 AI 에이전트에서 사용하는 형식으로 매핑
                self.user_info = {
                    'user_id': user_data.get('user_id'),
                    'username': user_data.get('id'),  # DB의 id 컬럼을 username으로 매핑
                    'name': user_data.get('name'),
                    'gender': user_data.get('gender', 'unknown'),
                    'age': self._calculate_age_from_birth_date(user_data.get('birth_date')),
                    'address': user_data.get('address', '서울특별시'),
                    'city': self._extract_city_from_address(user_data.get('address', '서울특별시')),
                    'email': user_data.get('email')
                }
                print(f"사용자 인증 성공: {user_name} (ID: {user_data.get('user_id')})")
                return True
            else:
                print(f"사용자 '{user_name}'를 데이터베이스에서 찾을 수 없습니다.")
                return False

        except Exception as e:
            print(f"사용자 인증 중 오류 발생: {e}")
            return False
        finally:
            # 연결 유지 (대화 히스토리 로드를 위해)
            pass

    def _calculate_age_from_birth_date(self, birth_date) -> int:
        """생년월일로부터 나이 계산"""
        if not birth_date:
            return 25  # 기본값

        try:
            from datetime import datetime
            if isinstance(birth_date, str):
                birth_date = datetime.strptime(birth_date, '%Y-%m-%d').date()
            elif hasattr(birth_date, 'year'):
                # datetime.date 객체인 경우
                pass
            else:
                return 25

            today = datetime.now().date()
            age = today.year - birth_date.year
            if today.month < birth_date.month or (today.month == birth_date.month and today.day < birth_date.day):
                age -= 1
            return max(age, 18)  # 최소 18세
        except:
            return 25  # 오류 시 기본값

    def _extract_city_from_address(self, address: str) -> str:
        """주소에서 도시명 추출"""
        if not address:
            return 'Seoul'

        city_mapping = {
            '서울': 'Seoul',
            '부산': 'Busan',
            '대구': 'Daegu',
            '인천': 'Incheon',
            '광주': 'Gwangju',
            '대전': 'Daejeon',
            '울산': 'Ulsan',
            '세종': 'Sejong'
        }

        for korean, english in city_mapping.items():
            if korean in address:
                return english

        return 'Seoul'  # 기본값

    def _load_conversation_history(self):
        """데이터베이스에서 대화 히스토리 로드"""
        try:
            if not self.user_info:
                return

            user_id = self.user_info['user_id']

            # 채팅 세션 ID가 없으면 생성 또는 조회
            if not self.chat_session_id:
                self.chat_session_id = self.db.create_or_get_chat_session(user_id)

            # 대화 히스토리 조회
            history = self.db.get_chat_history(user_id, self.chat_session_id, limit=20)

            # conversation_history 형식으로 변환
            self.conversation_history = []
            for msg in history:
                self.conversation_history.append({
                    'role': 'user' if msg['sender_type'] == 'User' else 'assistant',
                    'content': msg['message_content'],
                    'timestamp': msg['created_at'].isoformat() if hasattr(msg['created_at'], 'isoformat') else str(msg['created_at'])
                })

            print(f"대화 히스토리 로드 완료: {len(self.conversation_history)}개 메시지")

        except Exception as e:
            print(f"대화 히스토리 로드 실패: {e}")
            self.conversation_history = []

    def _load_style_information(self):
        """사용자 스타일 선호도 및 전체 스타일 정보 로드"""
        try:
            if not self.user_info or not self.user_info.get('user_id'):
                return

            user_id = self.user_info['user_id']

            # 사용자의 스타일 선호도 로드
            self.user_style_preferences = self.db.get_user_style_preferences(user_id)
            print(f"사용자 스타일 선호도 로드 완료: {len(self.user_style_preferences)}개")

            # 모든 스타일 카테고리 정보 로드 (AI 학습용)
            self.all_style_categories = self.db.get_all_style_categories()
            print(f"전체 스타일 카테고리 정보 로드 완료: {len(self.all_style_categories)}개")

            # 스타일 정보를 텍스트로 정리 (AI가 이해하기 쉽도록)
            self.style_knowledge = self._format_style_knowledge()

        except Exception as e:
            print(f"스타일 정보 로드 실패: {e}")
            self.user_style_preferences = []
            self.all_style_categories = []
            self.style_knowledge = ""

    def _format_style_knowledge(self) -> str:
        """스타일 정보를 AI가 이해하기 쉬운 텍스트 형태로 포맷"""
        try:
            knowledge_parts = []

            # 사용자 스타일 선호도
            if self.user_style_preferences:
                knowledge_parts.append("**사용자 선호 스타일:**")
                for style in self.user_style_preferences:
                    knowledge_parts.append(f"- {style['display_name']} ({style['category_name']}): {style['description']}")

            # 전체 스타일 카테고리 정보
            knowledge_parts.append("\n**전체 스타일 카테고리 정보:**")
            for style in self.all_style_categories:
                knowledge_parts.append(f"- {style['display_name']} ({style['category_name']}): {style['description']}")

            return "\n".join(knowledge_parts)

        except Exception as e:
            print(f"스타일 지식 포맷팅 실패: {e}")
            return ""

    def _get_user_preferred_style(self) -> str:
        """사용자의 선호 스타일을 데이터베이스에서 가져와서 적절한 형태로 변환"""
        try:
            if not hasattr(self, 'user_style_preferences') or not self.user_style_preferences:
                return None

            # 첫 번째 선호 스타일 사용 (여러 개인 경우 확장 가능)
            preferred_style = self.user_style_preferences[0]
            category_name = preferred_style['category_name'].lower()

            # 데이터베이스 스타일을 기존 시스템 형식으로 매핑
            style_mapping = {
                'formal': '포멀',
                'casual': '캐주얼',
                'street': '스트릿',
                'minimal': '미니멀',
                'modern': '모던',
                'sporty': '스포티',
                'outdoor': '아웃도어'
            }

            return style_mapping.get(category_name, '캐주얼')

        except Exception as e:
            print(f"사용자 선호 스타일 조회 실패: {e}")
            return None

    def save_message_to_db(self, user_message: str, ai_response: str):
        """대화 메시지를 데이터베이스에 저장"""
        try:
            if not self.chat_session_id:
                return

            # 사용자 메시지는 프론트엔드에서 이미 저장되었을 수 있으므로 체크
            # AI 응답만 저장하여 중복 방지
            self.db.save_chat_message(self.chat_session_id, 'AI', ai_response)

            print(f"AI 메시지 저장 완료: session_id={self.chat_session_id}")

        except Exception as e:
            print(f"메시지 저장 실패: {e}")

    def get_conversation_context(self) -> str:
        """대화 히스토리를 컨텍스트 문자열로 변환"""
        if not self.conversation_history:
            return "이번이 첫 대화입니다."

        context_parts = ["이전 대화 내용:"]

        # 최근 5개 메시지만 사용 (토큰 제한 고려)
        recent_messages = self.conversation_history[-5:] if len(self.conversation_history) > 5 else self.conversation_history

        for msg in recent_messages:
            role = "사용자" if msg.get('role') == 'user' else "AI"
            content = msg.get('content', '')
            context_parts.append(f"{role}: {content}")

        return "\n".join(context_parts)

    def _get_mysql_conversation_context(self, limit: int = 10) -> str:
        """MySQL에서 최근 대화 히스토리를 가져와서 컨텍스트 문자열만 반환 (TPO는 전용 테이블 사용)"""
        try:
            if not self.user_info or not self.chat_session_id:
                return "이번이 첫 대화입니다."

            user_id = self.user_info['user_id']

            # MySQL에서 최근 대화 히스토리 조회
            history = self.db.get_chat_history(user_id, self.chat_session_id, limit=limit)

            if not history:
                return "이번이 첫 대화입니다."

            context_parts = ["=== 이전 대화 내용 (최근 순) ==="]
            previous_recommendations = []

            for msg in history:
                role = "사용자" if msg['sender_type'] == 'User' else "AI"
                content = msg['message_content']

                # 이전 추천 내용 추출만 유지 (TPO는 전용 테이블 사용)
                if msg['sender_type'] == 'AI' and ('추천' in content or 'TPO' in content):
                    # 구체적인 아이템 이름 추출
                    import re
                    items = []

                    # 일반적인 의류 아이템 패턴 추출
                    patterns = [
                        r'(\w+\s*블레이저)', r'(\w+\s*치노\s*팬츠)', r'(\w+\s*니트)', r'(\w+\s*슬랙스)',
                        r'(\w+\s*카디건)', r'(\w+\s*셔츠)', r'(\w+\s*티셔츠)', r'(\w+\s*청바지)',
                        r'(\w+\s*코트)', r'(\w+\s*재킷)', r'(\w+\s*팬츠)', r'(\w+\s*바지)',
                        r'(\w+\s*원피스)', r'(\w+\s*스커트)', r'(\w+\s*조끼)'
                    ]

                    for pattern in patterns:
                        matches = re.findall(pattern, content, re.IGNORECASE)
                        items.extend(matches)

                    if items:
                        # 중복 제거
                        unique_items = list(set(items))
                        previous_recommendations.append(f"이전 추천 아이템: {', '.join(unique_items)}")
                    else:
                        # 패턴으로 찾지 못한 경우 전체 내용 요약
                        if len(content) > 150:
                            summary = content[:150] + "..."
                        else:
                            summary = content
                        previous_recommendations.append(f"이전 추천: {summary}")

                # 대화 내용 추가 (길이 제한)
                display_content = content[:150] + "..." if len(content) > 150 else content
                context_parts.append(f"{role}: {display_content}")

            # 이전 추천 요약 추가
            if previous_recommendations:
                context_parts.append("\n=== 이전 추천 이력 ===")
                # 최근 2개만 표시
                for rec in previous_recommendations[-2:]:
                    context_parts.append(rec)
                context_parts.append("\n절대 중요: 사용자가 '다른 옷' 또는 '다른 추천'을 요청했다면, 위의 이전 추천 아이템들과는 완전히 다른 새로운 아이템들로만 추천해주세요! 같은 아이템(블레이저, 치노 팬츠 등)은 절대 다시 추천하지 마세요!")

            print(f"MySQL 대화 컨텍스트 생성 완료: {len(history)}개 메시지 분석")
            return "\n".join(context_parts)

        except Exception as e:
            print(f"MySQL 대화 컨텍스트 생성 실패: {e}")
            return "대화 히스토리를 불러올 수 없습니다."

    def _create_workflow(self):
        workflow = StateGraph(AgentState)

        workflow.add_node("check_ambiguity", self.check_ambiguity)
        workflow.add_node("ask_clarification", self.ask_clarification)
        workflow.add_node("ask_confirmation", self.ask_confirmation)
        workflow.add_node("handle_irrelevant", self.handle_irrelevant)
        workflow.add_node("handle_greeting", self.handle_greeting)
        workflow.add_node("check_confirmation", self.check_confirmation)
        workflow.add_node("check_selection", self.check_selection)
        workflow.add_node("process_selection", self.process_selection)
        workflow.add_node("check_feedback", self.check_feedback)
        workflow.add_node("process_feedback", self.process_feedback)
        workflow.add_node("manage_history", self.manage_history)
        workflow.add_node("analyze_preferences", self.analyze_preferences)
        workflow.add_node("get_weather_context", self.get_weather_context)
        workflow.add_node("determine_style", self.determine_style)
        workflow.add_node("generate_recommendations", self.generate_recommendations)
        workflow.add_node("format_response", self.format_response)
        
        workflow.set_entry_point("check_ambiguity")
        
        # 조건부 라우팅
        workflow.add_conditional_edges(
            "check_ambiguity",
            self._should_ask_clarification,
            {
                "clarify": "ask_clarification",
                "confirm": "ask_confirmation",
                "selection": "check_selection",
                "feedback": "check_feedback",
                "continue": "manage_history",
                "irrelevant": "handle_irrelevant",
                "greeting": "handle_greeting"
            }
        )
        
        workflow.add_conditional_edges(
            "check_selection",
            self._should_process_selection,
            {
                "process": "process_selection",
                "continue": "manage_history"
            }
        )
        
        workflow.add_conditional_edges(
            "check_feedback",
            self._should_process_feedback,
            {
                "process": "process_feedback",
                "continue": "manage_history"
            }
        )
        
        workflow.add_conditional_edges(
            "check_confirmation",
            self._should_process_confirmation,
            {
                "process": "manage_history",
                "wait": END
            }
        )

        workflow.add_edge("ask_clarification", END)
        workflow.add_edge("ask_confirmation", END)
        workflow.add_edge("handle_irrelevant", END)
        workflow.add_edge("handle_greeting", END)
        workflow.add_edge("process_selection", END)
        workflow.add_edge("process_feedback", "manage_history")
        workflow.add_edge("manage_history", "analyze_preferences")
        workflow.add_edge("analyze_preferences", "get_weather_context")
        workflow.add_edge("get_weather_context", "determine_style")
        workflow.add_edge("determine_style", "generate_recommendations")
        workflow.add_edge("generate_recommendations", "format_response")
        workflow.add_edge("format_response", END)
        
        return workflow.compile()
    
    def _should_ask_clarification(self, state: AgentState) -> str:
        user_message = state["messages"][-1].content if state["messages"] else ""
        send_stream = state.get("stream_callback")

        print(f"DEBUG - Route decision for: '{user_message}'")

        # 인사말 검사를 가장 먼저 수행
        if self._is_greeting(user_message):
            print("DEBUG - Route: greeting")
            return "greeting"

        # 다른 옷/다른 추천 요청인지 확인
        alternative_keywords = ["다른 옷", "다른 추천", "다른 코디", "다른 스타일", "다른거", "다른 것", "바꿔", "변경", "새로운 추천"]
        is_alternative_request = any(keyword in user_message for keyword in alternative_keywords)

        if is_alternative_request:
            print("DEBUG - Alternative recommendation request detected")
            if send_stream:
                send_stream("다른 추천 요청 감지됨")
            # 전용 테이블에서 TPO 정보 복원
            try:
                if send_stream:
                    send_stream("이전 TPO 정보 조회 중...")

                db_tpo = self.load_tpo_from_db()
                if db_tpo:
                    state["accumulated_tpo"] = db_tpo.copy()
                    print(f"TPO 전용 테이블에서 정보 복원: {db_tpo}")

                if send_stream:
                    send_stream("AI가 TPO 정보 분석 중...")

                # AI가 이전 대화에서 TPO 정보를 분석
                tpo_analysis_prompt = f"""
                다음은 사용자와의 이전 대화 내용입니다. 이 대화에서 TPO(Time, Place, Occasion) 정보가 충분히 제공되었는지 분석해주세요.

                이전 대화 내용:
                {conversation_context}

                분석 기준:
                - Time (시간): 언제 입을지 (아침, 저녁, 오후 등)
                - Place (장소): 어디서 입을지 (공원, 카페, 회사, 학교 등)
                - Occasion (상황): 어떤 목적으로 입을지 (데이트, 면접, 파티, 산책 등)

                다음 JSON 형식으로만 응답하세요:
                {{
                    "has_sufficient_tpo": true 또는 false,
                    "extracted_tpo": {{
                        "time": "추출된 시간 정보 또는 null",
                        "place": "추출된 장소 정보 또는 null",
                        "occasion": "추출된 상황 정보 또는 null"
                    }},
                    "reason": "판단 이유"
                }}
                """

                response = self.client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": tpo_analysis_prompt}],
                    temperature=0.4,
                    max_tokens=800,
                    timeout=15
                )

                response_text = response.choices[0].message.content.strip()

                # JSON 파싱
                if response_text.startswith("```json"):
                    response_text = response_text[7:-3].strip()
                elif response_text.startswith("```"):
                    response_text = response_text[3:-3].strip()

                import json
                tpo_analysis = json.loads(response_text)

                print(f"DEBUG - AI TPO analysis: {tpo_analysis}")


                if tpo_analysis.get("has_sufficient_tpo", False):
                    print("DEBUG - Route: continue (Alternative request with sufficient TPO context)")
                    return "continue"
                else:
                    print("DEBUG - Route: clarify (Alternative request but insufficient TPO context)")

            except Exception as e:
                print(f"DEBUG - Error analyzing MySQL context with AI: {e}")

        # 시간 변경 요청 키워드 먼저 확인
        time_change_keywords = [
            "하루종일이 아니라", "아니라", "저녁으로", "아침으로", "점심으로", "오후로",
            "시간은", "시간을", "바꿔", "변경", "수정"
        ]

        # 시간 정보 제공 키워드 (추가 확인)
        time_info_keywords = [
            "새벽", "아침", "오전", "점심", "낮", "오후", "저녁", "밤", "심야",
            "새벽에", "아침에", "오전에", "점심에", "낮에", "오후에", "저녁에", "밤에"
        ]

        has_time_change_keyword = any(keyword in user_message for keyword in time_change_keywords)
        has_time_info_keyword = any(keyword in user_message for keyword in time_info_keywords)

        # 먼저 패션/의류 관련 질문인지 확인
        try:
            relevance_check_prompt = f"""
            다음 메시지가 의류 추천, 패션 상담, 옷 코디와 관련된 질문인지 판단해주세요.

            패션 관련으로 판단해야 하는 경우:
            - 옷, 의상, 코디, 패션, 스타일 관련 직접적 언급
            - 데이트, 면접, 파티, 회의, 미팅, 결혼식, 하객, 웨딩 등 특정 상황에서 입을 옷에 대한 질문
            - "뭐 입지?", "어떤 옷?", "코디 추천", "하객룩", "결혼식 룩" 등의 표현
            - **특정 활동이나 장소를 언급하는 경우 (옷 추천이 필요한 상황):**
              * "산책", "쇼핑", "운동", "여행", "식사", "모임", "결혼식", "하객", "결혼식 참석"
              * "공원", "카페", "식당", "회사", "학교", "집"
              * "내일", "오늘", "저녁", "아침" + 활동/장소 조합
            - 이전에 패션 추천을 받은 후 시간, 장소, 상황을 수정하는 요청
            - "시간은 아침이야", "저녁이 아니라 오후야", "장소는 실내야" 등 TPO 수정 요청
            - 추천받은 옷에 대한 피드백이나 수정 요청
            - "하루종일이 아니라 저녁으로", "아침으로 바꿔줘" 등 시간 변경 요청

            **예시**: "내일 저녁에 공원 산책", "오늘 카페 가기", "주말에 쇼핑몰", "회사 미팅", "친구 결혼식 하객 룩", "결혼식 참석", "하객 복장" 등은 모두 패션 관련으로 판단

            **중요**: 다음 키워드가 포함된 경우 무조건 패션 관련으로 판단:
            시간 변경: {time_change_keywords}
            시간 정보: {time_info_keywords}

            메시지: "{user_message}"

            다음 JSON 형식으로만 응답하세요:
            {{
                "is_fashion_related": true 또는 false,
                "reason": "판단 이유"
            }}
            """

            response = self.client.chat.completions.create(
                model="gpt-5-mini",
                messages=[{"role": "user", "content": relevance_check_prompt}],
                temperature=0.4,
                max_tokens=800,
                timeout=20
            )
            relevance_response = response.choices[0].message.content.strip()

            # JSON 파싱
            if relevance_response.startswith("```json"):
                relevance_response = relevance_response[7:-3].strip()
            elif relevance_response.startswith("```"):
                relevance_response = relevance_response[3:-3].strip()

            import json
            relevance_result = json.loads(relevance_response)

            print(f"DEBUG - 패션 관련성 검사: {relevance_result}")

            # 시간 변경 키워드가 있으면 강제로 패션 관련으로 처리
            if has_time_change_keyword:
                print(f"DEBUG - 시간 변경 키워드 감지, 강제로 패션 관련 처리: {user_message}")
                relevance_result["is_fashion_related"] = True

            # 시간 정보 키워드가 있으면 강제로 패션 관련으로 처리
            if has_time_info_keyword:
                print(f"DEBUG - 시간 정보 키워드 감지, 강제로 패션 관련 처리: {user_message}")
                relevance_result["is_fashion_related"] = True

            # 이미 TPO 정보가 누적되어 있으면 패션 상담 진행 중으로 간주
            accumulated_tpo = state.get("accumulated_tpo", {})
            has_accumulated_tpo = any(v and v != "정보없음" for v in accumulated_tpo.values())

            if has_accumulated_tpo:
                print(f"DEBUG - 기존 TPO 정보 있음, 패션 관련으로 처리: {accumulated_tpo}")
                relevance_result["is_fashion_related"] = True

            # 패션과 관련없는 질문이면 거부
            if not relevance_result.get("is_fashion_related", False):
                print("DEBUG - Route: irrelevant (패션 관련 없음)")
                return "irrelevant"

            # 패션 관련 질문이면 TPO 분석 진행
            # MySQL에서 대화 히스토리 가져오기
            conversation_context = ""
            if self.user_info and self.chat_session_id:
                try:
                    user_id = self.user_info['user_id']
                    history = self.db.get_chat_history(user_id, self.chat_session_id, limit=10)

                    if history:
                        user_messages = []
                        for msg in history:
                            if msg['sender_type'] == 'User':
                                user_messages.append(msg['message_content'])

                        if user_messages:
                            conversation_context = f"\n\n이전 사용자 메시지들:\n" + "\n".join(user_messages)
                except Exception as e:
                    print(f"대화 히스토리 조회 중 오류: {e}")

            tpo_analysis_prompt = f"""
            다음 전체 대화 맥락에서 TPO(Time, Place, Occasion) 정보를 종합적으로 분석해주세요.
            각 항목이 명확하게 언급되었으면 해당 내용을, 없으면 null을 반환하세요.

            현재 메시지: "{user_message}"{conversation_context}

            **시간 키워드 매핑 규칙 (반드시 준수):**
            - "새벽", "새벽녘", "새벽에" → "새벽"
            - "아침", "오전", "모닝", "아침에", "오전에" → "아침"
            - "점심", "점심시간", "점심때", "낮", "정오", "12시" → "점심"
            - "오후", "애프터눈", "오후시간" → "오후"
            - "저녁", "밤", "나이트", "저녁시간", "디너" → "저녁"
            - "심야", "늦은밤", "새벽전" → "심야"
            - "내일", "이따", "나중에", "하루종일", "온종일", "종일" → "하루종일"

            다음 JSON 형식으로만 응답하세요:
            {{
                "time": "시간 정보 또는 null",
                "place": "장소 정보 또는 null",
                "occasion": "상황/목적 정보 또는 null"
            }}
            """

            response = self.client.chat.completions.create(
                model="gpt-5-mini",
                messages=[{"role": "user", "content": tpo_analysis_prompt}],
                temperature=0.4,
                max_tokens=800,
                timeout=20
            )
            response_text = response.choices[0].message.content.strip()

            # JSON 파싱
            if response_text.startswith("```json"):
                response_text = response_text[7:-3].strip()
            elif response_text.startswith("```"):
                response_text = response_text[3:-3].strip()

            import json
            detected_tpo = json.loads(response_text)

            # 기존 accumulated_tpo와 병합
            accumulated_tpo = state.get("accumulated_tpo", {})

            # 새로 감지된 TPO와 기존 누적 TPO 병합
            for key, value in detected_tpo.items():
                if value and value != "null":
                    # 시간 정보는 기존 값이 있으면 보존 (명시적 변경 요청 제외)
                    if key == "time" and accumulated_tpo.get(key) and accumulated_tpo.get(key) != "정보없음":
                        print(f"🔒 기존 시간 정보 보존: {accumulated_tpo.get(key)} (새 분석 {value} 무시)")
                        continue
                    accumulated_tpo[key] = value

            # 장소가 없으면 기본값 설정
            if not accumulated_tpo.get("place"):
                accumulated_tpo["place"] = "집근처"

            # 상태에 누적 TPO 저장
            state["accumulated_tpo"] = accumulated_tpo

            # null이 아닌 값들만 카운트 (누적된 정보 기준)
            tpo_count = sum(1 for v in accumulated_tpo.values() if v and v != "null")
            print(f"DEBUG - AI TPO count: {tpo_count}, detected_tpo: {detected_tpo}")
            print(f"DEBUG - 누적된 TPO: {accumulated_tpo}")

            if send_stream:
                time_val = accumulated_tpo.get("time", "null")
                place_val = accumulated_tpo.get("place", "null")
                occasion_val = accumulated_tpo.get("occasion", "null")
                send_stream(f"누적된 TPO: 시간({time_val}), 장소({place_val}), 상황({occasion_val})")
                send_stream(f"TPO 완성도: {tpo_count}/3개 항목 확인됨")

            # TPO 3개가 모두 있어야 바로 추천 (더 엄격한 조건)
            if tpo_count >= 3:
                # 시간 정보가 구체적인지 확인
                time_val = accumulated_tpo.get("time", "")
                if time_val in ["하루종일", "온종일", "종일", "정보없음", "null"]:
                    print(f"DEBUG - Route: clarify (시간 정보가 불명확함: {time_val})")
                    if send_stream:
                        send_stream("시간 정보를 더 구체적으로 알려주세요.")

                    # 명확화 질문 설정
                    state["needs_clarification"] = True
                    state["missing_tpo"] = ["time"]
                    state["clarification_questions"] = ["아침, 점심, 저녁 중 언제 데이트하실 예정인가요?"]
                    state["identified_tpo"] = {
                        "place": accumulated_tpo.get("place", ""),
                        "occasion": accumulated_tpo.get("occasion", "")
                    }
                    return "clarify"

                print("DEBUG - Route: continue (TPO 3개 모두 충족)")
                if send_stream:
                    send_stream("TPO 정보 충분함 - 바로 추천 생성 가능")
                return "continue"

            # TPO가 2개만 있고, 그 중 하나가 구체적인 place나 occasion인 경우에만 추천
            elif tpo_count == 2:
                place = accumulated_tpo.get("place", "")
                occasion = accumulated_tpo.get("occasion", "")

                # 구체적인 장소나 상황이 있는지 확인
                specific_keywords = ["공원", "카페", "레스토랑", "회사", "학교", "데이트", "미팅", "면접", "파티", "운동", "결혼식", "하객", "하객룩", "웨딩", "결혼식참석"]
                has_specific_context = any(keyword in (place + occasion) for keyword in specific_keywords)

                if has_specific_context:
                    print("DEBUG - Route: continue (TPO 2개 + 구체적 상황)")
                    return "continue"

        except Exception as e:
            print(f"DEBUG - TPO 분석 오류: {e}")

        if state.get("needs_clarification", False):
            print("DEBUG - Route: clarify")
            return "clarify"
        elif state.get("needs_confirmation", False):
            print("DEBUG - Route: confirm")
            return "confirm"
        elif self._is_selection_message(state):
            print("DEBUG - Route: selection")
            return "selection"
        elif self._is_feedback_message(state):
            print("DEBUG - Route: feedback")
            return "feedback"
        else:
            print("DEBUG - Route: continue")
            return "continue"
    
    def _should_process_selection(self, state: AgentState) -> str:
        return "process" if state.get("has_selection", False) else "continue"
        
    def _should_process_feedback(self, state: AgentState) -> str:
        return "process" if state.get("has_feedback", False) else "continue"

    def _should_process_confirmation(self, state: AgentState) -> str:
        return "process" if state.get("is_confirmed", False) else "wait"
    
    def _is_feedback_message(self, state: AgentState) -> bool:
        """사용자 메시지가 피드백인지 확인"""
        user_message = state["messages"][-1].content if state["messages"] else ""
        
        # 피드백 키워드 확인
        feedback_keywords = [
            "마음에 들지", "맘에 안", "별로", "다른", "바꿔", "바꾸", 
            "다시", "재추천", "아니야", "싫어", "없나", "다른걸로",
            "너무", "좀 더", "말고", "제외", "빼고", "안 좋", "좋지 않"
        ]
        
        return any(keyword in user_message for keyword in feedback_keywords)
    
    def _is_selection_message(self, state: AgentState) -> bool:
        """사용자 메시지가 선택 관련인지 확인"""
        user_message = state["messages"][-1].content if state["messages"] else ""
        
        # 현재 대화 히스토리에서 최근에 추천이 있었는지 확인 (더 간단한 방법)
        conversation_history = state.get("conversation_history", [])
        
        # 최근 대화에서 추천 관련 키워드가 있었는지 확인 
        has_recent_recommendation = len(conversation_history) > 0
        
        # 선택 관련 키워드 확인 (더 포괄적으로)
        selection_keywords = [
            "번째", "첫번째", "두번째", "세번째", "네번째", "다섯번째",
            "1번", "2번", "3번", "4번", "5번",
            "선택", "정했어", "정했습니다", "정할게", "정하겠", "결정", "이걸로", "이것으로",
            "맘에 들어", "마음에 들어", "좋아", "좋네", "괜찮", "이거다", "이거로"
        ]
        
        # 선택 키워드가 있고 최근에 대화가 있었다면 선택으로 판단
        has_selection_keyword = any(keyword in user_message for keyword in selection_keywords)
        
        print(f"DEBUG - Selection check: '{user_message}' -> has_recent: {has_recent_recommendation}, has_keyword: {has_selection_keyword}")
        
        return has_recent_recommendation and has_selection_keyword
    
    def _extract_tpo_keywords(self, message: str) -> dict:
        """키워드 기반으로 직접 TPO 정보 추출"""
        message_lower = message.lower()
        tpo = {"time": None, "place": None, "occasion": None}

        # Time 키워드 추출
        time_keywords = {
            "새벽": ["새벽", "새벽녘", "새벽에"],
            "아침": ["아침", "오전", "모닝", "아침에", "오전에"],
            "점심": ["점심", "점심시간", "점심때", "낮", "정오", "12시"],
            "오후": ["오후", "애프터눈", "오후시간", "2시", "3시", "4시", "5시"],
            "저녁": ["저녁", "밤", "나이트", "저녁시간", "디너", "6시", "7시", "8시", "9시", "10시"]
        }

        for time_value, keywords in time_keywords.items():
            if any(keyword in message_lower for keyword in keywords):
                tpo["time"] = time_value
                break

        # Place 키워드 추출
        place_keywords = {
            "카페": ["카페", "커피숍", "스타벅스", "이디야", "투썸"],
            "식당": ["식당", "레스토랑", "음식점"],
            "쇼핑몰": ["쇼핑몰", "백화점", "아울렛"],
            "회사": ["회사", "직장", "사무실"],
            "학교": ["학교", "대학교", "캠퍼스"],
            "공원": ["공원", "산책로"],
            "집": ["집", "집에서", "집근처"]
        }

        for place_value, keywords in place_keywords.items():
            if any(keyword in message_lower for keyword in keywords):
                tpo["place"] = place_value
                break

        # Occasion 키워드 추출
        occasion_keywords = {
            "공부": ["공부", "스터디", "독서", "혼자 공부", "공부하러", "공부해", "공부할"],
            "데이트": ["데이트", "소개팅", "연인", "애인"],
            "업무": ["미팅", "회의", "업무", "일", "비즈니스"],
            "운동": ["운동", "헬스", "요가", "필라테스", "조깅"],
            "쇼핑": ["쇼핑", "구매", "장보기"],
            "여가": ["산책", "걷기", "여행", "나들이"],
            "사교": ["파티", "모임", "만남", "약속"]
        }

        for occasion_value, keywords in occasion_keywords.items():
            if any(keyword in message_lower for keyword in keywords):
                tpo["occasion"] = occasion_value
                break

        return tpo

    def check_ambiguity(self, state: AgentState) -> AgentState:
        user_message = state["messages"][-1].content if state["messages"] else ""
        recent_history = state.get("recent_history", [])

        # 전용 TPO 테이블에서 기존 정보 복원
        if not state.get("accumulated_tpo") or not any(v and v != "정보없음" for v in state.get("accumulated_tpo", {}).values()):
            try:
                db_tpo = self.load_tpo_from_db()
                if db_tpo:
                    state["accumulated_tpo"] = db_tpo.copy()
                    print(f"🔄 check_ambiguity에서 TPO 전용 테이블에서 복원: {db_tpo}")
            except Exception as e:
                print(f"TPO 테이블 복원 실패: {e}")

        # 이전 대화 내역 포함
        history_context = ""
        if recent_history:
            history_context = "\n이전 대화 내역:\n"
            for i, conv in enumerate(recent_history, 1):
                history_context += f"{i}. {conv.get('message_content', conv.get('user_input', ''))}\n"
        
        # 사용자가 바로 추천을 원하는 의도 감지 (더 강화된 키워드)
        immediate_request_keywords = ["바로", "즉시", "지금", "당장", "추천해", "추천!!", "빨리", "바로추천", "즉시추천", "지금추천"]
        wants_immediate = any(keyword in user_message for keyword in immediate_request_keywords)

        # 연속된 요청 감지 (동일한 내용을 다시 요청하는 경우)
        is_repeated_request = False
        if recent_history and len(recent_history) >= 2:
            last_user_message = recent_history[-2].get('message_content', '') if recent_history[-2].get('sender_type') == 'User' else ''
            if last_user_message and len(user_message) > 3 and user_message in last_user_message:
                is_repeated_request = True

        # 이전에 AI가 이미 몇 번 정보를 요청했는지 확인
        ai_question_count = 0
        if recent_history:
            for msg in recent_history:
                if msg.get('sender_type') == 'AI':
                    content = msg.get('message_content', '')
                    if any(phrase in content for phrase in ["TPO 정보가 필요해요", "정보가 뭔가요", "알려주세요", "어디에서", "언제", "상황"]):
                        ai_question_count += 1

        previous_ai_asked = ai_question_count >= 1
        multiple_ai_questions = ai_question_count >= 2

        # 키워드 기반으로 직접 TPO 추출 (AI 모델에 의존하지 않음)
        keyword_tpo = self._extract_tpo_keywords(user_message)
        print(f"DEBUG - 키워드 추출 TPO: {keyword_tpo}")

        # 이전에 수집된 TPO 정보 확인
        accumulated_tpo = state.get("accumulated_tpo", {})

        # 키워드 TPO를 누적 TPO에 병합
        for key, value in keyword_tpo.items():
            if value and value not in ["null", "정보없음", "", None]:
                if not accumulated_tpo.get(key) or accumulated_tpo.get(key) in ["null", "정보없음", "", None]:
                    accumulated_tpo[key] = value
                    print(f"🔍 키워드로 새로운 {key} 정보 추출: {value}")

        # 첫 번째 메시지에서 "카페" 키워드가 있었는지 확인 (대화 히스토리에서)
        if not accumulated_tpo.get("place") and state.get("messages"):
            first_message = state["messages"][0].content if len(state["messages"]) > 0 else ""
            if "카페" in first_message.lower():
                accumulated_tpo["place"] = "카페"
                print(f"🔍 첫 번째 메시지에서 place 추출: 카페")

        collected_tpo_count = sum(1 for value in accumulated_tpo.values() if value and value not in ["null", "정보없음", "", None])

        print(f"DEBUG - TPO 수집 현황: {accumulated_tpo}")
        print(f"DEBUG - 유효한 TPO 개수: {collected_tpo_count}")

        # 상황 변화 확인
        situation_changed = state.get("situation_changed", False)

        prompt = f"""
        사용자의 메시지와 이전 대화를 종합하여 TPO(Time, Place, Occasion) 분석 후 추천 단계를 결정하세요.

        {history_context}
        현재 사용자 메시지: {user_message}

        **이미 수집된 TPO 정보 ({collected_tpo_count}/3개):**
        - Time: {accumulated_tpo.get('time', '없음')}
        - Place: {accumulated_tpo.get('place', '없음')}
        - Occasion: {accumulated_tpo.get('occasion', '없음')}

        **대화 맥락 분석:**
        - 사용자가 바로 추천을 원하는가: {wants_immediate}
        - AI가 정보를 요청한 횟수: {ai_question_count}번
        - AI가 2번 이상 질문했는가: {multiple_ai_questions}
        - 동일한 요청 반복인가: {is_repeated_request}
        - 상황 변화가 감지되었는가: {situation_changed}

        **이미 수집된 TPO 정보 (기존 정보와 중복되지 않도록 주의):**
        - Time: {accumulated_tpo.get('time', '없음')}
        - Place: {accumulated_tpo.get('place', '없음')}
        - Occasion: {accumulated_tpo.get('occasion', '없음')}

        **TPO 우선순위 분석 기준:**
        1. Time(시간): 언제 입을지 - 새벽, 아침, 오전, 점심, 점심시간, 오후, 저녁, 밤, 심야, 하루종일, 평일, 주말, 내일, 오늘, 이따, 나중에 등
        2. Place(장소): 어디서 입을지 - 회사, 학교, 집, 집근처, 카페, 식당, 쇼핑몰, 야외, 실내, 공원, 거리 등
        3. Occasion(상황/목적): 무엇을 할 때 입을지 - 데이트, 미팅, 파티, 운동, 쇼핑, 식사, 친구만남, 모임 등

        **시간 키워드 매핑 (정확히 따라야 함):**
        **구체적 시간대 (우선):**
        - "새벽", "새벽녘", "새벽에" → "새벽"
        - "아침", "오전", "모닝", "아침에", "오전에" → "아침"
        - "점심", "점심시간", "점심때", "낮", "정오", "12시" → "점심"
        - "오후", "애프터눈", "오후시간" → "오후"
        - "저녁", "밤", "나이트", "저녁시간", "디너" → "저녁"
        - "심야", "늦은밤", "새벽전" → "심야"

        **불명확한 시간 (명확화 필요):**
        - "내일", "이따", "나중에", "하루종일", "온종일", "종일" → "정보없음"

        **중요 규칙:** 구체적 시간대가 명시되지 않으면 "정보없음"으로 처리하여 사용자에게 명확화 요청

        ** 중요: 반드시 다음 우선순위 규칙을 따라야 합니다:**

        **1순위 - 즉시 추천 진행 (needs_clarification: false, needs_confirmation: false):**
        - 수집된 TPO가 2개 이상인 경우 (현재: {collected_tpo_count}개)
        - AI가 이미 2번 이상 질문한 경우 (현재: {ai_question_count}번)
        - 사용자가 바로 추천을 요청하는 경우
        - 상황 변화가 감지된 경우 (기존 대화 맥락 유지하며 바로 추천)

        **2순위 - 정보 수집 (needs_clarification: true):**
        - 수집된 TPO가 1개 이하이고 AI 질문이 2번 미만인 경우만

         현재 상황: TPO {collected_tpo_count}개 수집됨, AI {ai_question_count}번 질문함, 상황변화: {situation_changed}
        → {collected_tpo_count >= 2 or ai_question_count >= 2 or situation_changed}이면 무조건 추천 진행!
        
        JSON 형식으로 응답하세요:
        {{
            "needs_clarification": true/false,
            "needs_confirmation": true/false,
            "identified_tpo": {{
                "time": "현재 메시지에서 새로 추출된 시간 정보 또는 null",
                "place": "현재 메시지에서 새로 추출된 장소 정보 또는 null",
                "occasion": "현재 메시지에서 새로 추출된 상황 정보 또는 null"
            }},
            "missing_tpo": ["아직 부족한 TPO 요소들 (이미 수집된 정보 제외)"],
            "clarification_questions": ["부족한 TPO 요소만 묻는 질문 1-2개"],
            "confirmation_message": "TPO 충족시 확인 메시지"
        }}

        **필수 예시 (반드시 따라야 함):**
        - TPO 0개, AI 0번 질문 → needs_clarification: true
        - TPO 1개, AI 1번 질문 → needs_clarification: true
        - TPO 2개 (place + occasion) → needs_clarification: false, needs_confirmation: false
        - TPO 1개, AI 2번 질문 → needs_clarification: false, needs_confirmation: false
        - TPO 3개 → needs_clarification: false, needs_confirmation: false

        **중요 규칙:**
        1. 이미 수집된 TPO 정보가 2개 이상이면 무조건 needs_clarification: false로 설정
        2. "공부", "스터디" 등 활동이 명시된 경우 반드시 occasion으로 인식
        3. AI가 2번 이상 질문했으면 더 이상 질문하지 말 것
        4. 기존 TPO 정보와 새로 추출된 정보를 중복으로 카운트하지 말 것

        **예시:**
        - "저녁 8시에 혼자 공부하러" → time:"저녁", occasion:"공부" → 2개 TPO로 바로 추천
        """
        
        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                max_tokens=800,
                timeout=20
            )
            
            response_text = response.choices[0].message.content.strip()
            if response_text.startswith('```json'):
                response_text = response_text[7:-3].strip()
            elif response_text.startswith('```'):
                response_text = response_text[3:-3].strip()
            
            ambiguity_check = json.loads(response_text)

            # 시간 정보 필수 체크
            current_time = accumulated_tpo.get("time")
            valid_times = ["새벽", "아침", "점심", "오후", "저녁", "심야", "하루종일", "내일", "오늘", "이따", "나중에"]

            # AI 모델 응답을 받기 전에 먼저 로직으로 판단
            should_proceed = False
            proceed_reason = ""

            # 1순위: 상황 변화가 감지된 경우 바로 추천 진행
            if situation_changed:
                should_proceed = True
                proceed_reason = f"상황 변화 감지: TPO {collected_tpo_count}개"
            # 2순위: 충분한 TPO 정보가 모인 경우 (2개 이상) 바로 추천 진행
            elif collected_tpo_count >= 2:
                should_proceed = True
                proceed_reason = f"충분한 TPO 정보: {collected_tpo_count}개"
            # 3순위: AI가 2번 이상 질문한 경우 더 이상 질문하지 않고 바로 추천 진행
            elif ai_question_count >= 2:
                should_proceed = True
                proceed_reason = f"AI 질문 횟수 초과: {ai_question_count}번"

            # 강제 추천 진행 조건이 충족되면 AI 모델 응답 무시
            if should_proceed:
                print(f"✅ 강제 추천 진행: {proceed_reason}")
                state["needs_clarification"] = False
                state["needs_confirmation"] = False
                # 키워드로 추출된 TPO를 state에 저장
                state["accumulated_tpo"] = accumulated_tpo
                self.save_tpo_to_db(accumulated_tpo)
                print(f"💾 키워드 추출 TPO 저장 완료: {accumulated_tpo}")
                return state
            # 그렇지 않은 경우에만 AI 모델 응답 사용 (TPO 1개 이하, AI 질문 1번 이하)
            elif collected_tpo_count <= 1 and ai_question_count < 2:
                # 여기서만 AI 모델 응답을 따름
                state["needs_clarification"] = ambiguity_check["needs_clarification"]
                state["needs_confirmation"] = ambiguity_check.get("needs_confirmation", False)
                print(f"❓ AI 모델 판단 사용: TPO {collected_tpo_count}개, AI 질문 {ai_question_count}번")
            else:
                # 기본적으로는 추천 진행
                print(f"✅ 기본 추천 진행: TPO {collected_tpo_count}개, AI 질문 {ai_question_count}번")
                state["needs_clarification"] = False
                state["needs_confirmation"] = False

            state["clarification_questions"] = ambiguity_check.get("clarification_questions", [])
            state["confirmation_message"] = ambiguity_check.get("confirmation_message", "")
            state["identified_tpo"] = ambiguity_check.get("identified_tpo", {})
            state["missing_tpo"] = ambiguity_check.get("missing_tpo", [])

            # 기존 TPO 정보 보존 로직 개선
            user_message = state.get("messages", [])[-1].content if state.get("messages") else ""

            # 명시적 시간 변경 키워드 감지
            time_change_keywords = ["저녁이 아니라", "아침이 아니라", "점심이 아니라", "오후가 아니라", "새벽이 아니라", "심야가 아니라"]
            explicit_time_change = any(keyword in user_message for keyword in time_change_keywords)

            # TPO 정보를 누적으로 저장 (기존 정보 최대한 보존)
            new_tpo = ambiguity_check.get("identified_tpo", {})

            # 기존 정보 유지하면서 새 정보만 업데이트
            for key in ["time", "place", "occasion"]:
                new_value = new_tpo.get(key)
                current_value = accumulated_tpo.get(key)

                if key == "time":
                    # 명시적 시간 변경 요청이 있는 경우만 시간 변경
                    if explicit_time_change and new_value and new_value != "null":
                        # "내일"이 포함된 메시지에서 구체적 시간이 없을 때만 "하루종일"로 보정
                        if "내일" in user_message and new_value in ["정보없음", "null"] and new_value != "하루종일":
                            print(f"🚫 '내일' 키워드 발견으로 시간 강제 보정: {new_value} → 하루종일")
                            new_value = "하루종일"
                        print(f"⚡ 명시적 시간 변경 감지: {current_value} → {new_value}")
                        accumulated_tpo[key] = new_value
                    elif not current_value or current_value == "정보없음":
                        # 기존 시간 정보가 없는 경우에만 새 시간 적용
                        if new_value and new_value != "null":
                            if "내일" in user_message and new_value in ["정보없음", "null"] and new_value != "하루종일":
                                print(f"🚫 '내일' 키워드 발견으로 시간 강제 보정: {new_value} → 하루종일")
                                new_value = "하루종일"
                            print(f"🆕 check_ambiguity에서 새로운 시간 정보 적용: {new_value}")
                            accumulated_tpo[key] = new_value
                    else:
                        # 기존 시간 정보 보존
                        print(f"🔒 check_ambiguity에서 기존 시간 정보 보존: {current_value}")
                else:
                    # place와 occasion은 새 값이 있으면 우선 적용, 없으면 기존 값 유지
                    if new_value and new_value not in ["null", "정보없음", ""]:
                        accumulated_tpo[key] = new_value
                        print(f"🆕 check_ambiguity에서 새로운 {key} 정보 적용: {new_value}")
                    elif current_value and current_value not in ["정보없음", "", None]:
                        # 기존 값 명시적으로 유지
                        accumulated_tpo[key] = current_value
                        print(f"🔒 check_ambiguity에서 기존 {key} 정보 보존: {current_value}")
                    else:
                        # 둘 다 없으면 기본값 설정 (place만)
                        if key == "place":
                            accumulated_tpo[key] = "집근처"
                            print(f"🏠 기본 place 값 설정: 집근처")

            # 장소가 없으면 기본값 "집근처"로 설정
            if not accumulated_tpo.get("place"):
                accumulated_tpo["place"] = "집근처"

            state["accumulated_tpo"] = accumulated_tpo
            print(f"누적된 TPO 정보: {accumulated_tpo}")

            # 최종 TPO 카운트 재계산
            final_tpo_count = sum(1 for value in accumulated_tpo.values() if value and value not in ["null", "정보없음", "", None])
            print(f"DEBUG - 최종 유효한 TPO 개수: {final_tpo_count}")

            # 업데이트된 TPO 정보를 전용 테이블에 저장
            self.save_tpo_to_db(accumulated_tpo)
            
        except Exception as e:
            print(f"모호성 검사 오류: {e}")
            state["needs_clarification"] = False
            state["clarification_questions"] = []
        
        return state

    def handle_irrelevant(self, state: AgentState) -> AgentState:
        """패션과 관련없는 질문에 대한 응답 - 다양한 응답 제공"""

        # 다양한 예외처리 응답 템플릿들 (더 많은 옵션 제공)
        irrelevant_responses = [
            """**어머, 손님! 그런 건 저희 매장에서 도와드릴 수 없어요**

저희는 **패션 전문점**이라서요! 이런 걸로 도와드릴 수 있답니다:

• **데이트, 면접, 파티** 등 상황별 옷 추천
• **스타일링 팁**과 **컬러 매칭** 조언
• **TPO에 맞는** 완벽한 코디 제안
✨ **체형별, 취향별** 맞춤 스타일링

**옷 관련해서 뭐든지 편하게 말씀해주세요!**
손님한테 딱 맞는 스타일로 코디해드릴게요""",

            """**아, 손님! 죄송하지만 그런 건 저희가 도와드리기 어려워요**

저희는 **옷 코디 전문 매장**이거든요! 대신 이런 걸로 도와드릴 수 있어요:

• **상황별 완벽한 코디** (데이트/면접/결혼식 등)
• **개인 스타일 맞춤 추천**
• **컬러 조합과 스타일링 노하우**
• **트렌드 반영한 세련된 룩**

**패션 관련해서라면 뭐든 물어보세요!**
손님의 매력을 극대화할 코디를 제안해드릴게요""",

            """**안타깝지만 그런 질문은 저희 분야가 아니네요**

저희는 **스타일링 전문가**라서 이런 것들이 특기랍니다:

• **TPO 맞춤 코디 추천**
• **개성 있는 스타일 제안**
• **체형 보완 스타일링**
• **트렌디한 컬러 매칭**

**옷차림이나 스타일링에 대한 고민이 있으시면 언제든지 말씀해주세요!**
손님만의 특별한 룩을 만들어드릴게요""",

            """**음... 그건 저희 매장에서 다룰 수 없는 분야예요**

하지만 **패션 스타일링**이라면 저희가 최고거든요! 이런 걸 도와드릴 수 있어요:

• **시즌별 트렌드 코디**
• **특별한 날 완벽한 룩**
• **퍼스널 컬러 맞춤 스타일**
• **상황별 드레스 코드 가이드**

**어떤 옷 관련 고민이든 편하게 얘기해주세요!**
손님의 스타일을 한층 업그레이드해드릴게요""",

            """**아쉽게도 그런 건 저희가 도와드릴 수 없어요**

저희는 **의류 코디네이터**라서 이런 분야가 전문이에요:

• **개인별 맞춤 스타일링**
• **이벤트별 완벽 코디**
• **계절감 있는 패션 제안**
• **매력 포인트 극대화**

**패션이나 스타일에 관한 질문이라면 뭐든 환영이에요!**
손님께 딱 어울리는 코디를 찾아드릴게요""",

            """**손님, 그런 문의는 저희가 도와드리기 힘들어요**

저희는 **스타일 컨설턴트**여서 이런 것들을 도와드릴 수 있어요:

• **트렌드 분석과 스타일 추천**
• **연령대별 맞춤 패션 가이드**
• **브랜드별 코디 노하우**
• **소재와 실루엣 매칭**

**스타일이나 패션에 대한 궁금증이 있으시면 편하게 물어보세요!**
손님의 개성을 살린 완벽한 룩을 제안해드릴게요""",

            """**죄송해요, 그 분야는 저희 전문이 아니네요**

저희는 **패션 코디 컨설팅** 전문이라 이런 걸 잘해요:

• **업무별 드레스코드 가이드** (회사/미팅/프레젠테이션)
• **관계별 스타일링** (친구/연인/가족 모임)
• **장소별 코디 팁** (카페/레스토랑/쇼핑몰/야외)
• **날씨별 옷차림 가이드**

**패션 관련 어떤 고민이라도 말씀해주세요!**
손님의 라이프스타일에 딱 맞는 코디를 제안해드릴게요""",

            """**그런 질문은 저희 영역이 아니어서요**

저희는 **개인 맞춤 스타일리스트**로서 이런 걸 도와드릴 수 있어요:

• **체형별 보정 스타일링**
• **퍼스널 컬러 진단과 활용법**
• **유행 아이템 활용 코디**
• **클래식부터 트렌디까지 다양한 스타일**

**어떤 옷 관련 고민이든지 자유롭게 상담해주세요!**
손님만의 특별하고 매력적인 스타일을 만들어드릴게요"""
        ]

        # 하나의 응답만 랜덤하게 선택
        selected_response = random.choice(irrelevant_responses)

        state["messages"].append(AIMessage(content=selected_response))
        return state

    def _is_greeting(self, message: str) -> bool:
        """메시지가 인사말인지 판단"""
        greeting_patterns = [
            "안녕", "안녕하세요", "안녕하십니까", "반갑", "처음 뵙겠습니다",
            "hello", "hi", "hey", "good morning", "good afternoon", "good evening",
            "어서오세요", "환영", "반가워", "좋은 아침", "좋은 오후", "좋은 저녁",
            "하이", "헬로", "헬로우", "하위", "방가", "반가워요", "오랜만", "인사드려요",
            "처음이에요", "처음 와봐요", "처음 왔어요", "처음입니다", "만나뵙겠습니다"
        ]

        message_lower = message.lower().strip()

        # 단순한 인사말 체크
        for pattern in greeting_patterns:
            if pattern.lower() in message_lower:
                return True

        return False

    def handle_greeting(self, state: AgentState) -> AgentState:
        """인사말 응답 처리"""

        # 다양한 인사말 응답 템플릿들
        greeting_responses = [
            """안녕하세요! 패션 코디 전문 매장에 오신 걸 환영해요!

손님의 완벽한 스타일링을 위해 여기 있답니다.

데이트 코디, 면접 룩, 파티 드레스부터 일상 캐주얼까지
어떤 상황의 옷차림이든 편하게 말씀해주세요!

오늘 어떤 코디를 도와드릴까요?""",

            """반가워요! 스타일링 전문가가 도와드릴게요!

TPO에 맞는 완벽한 코디부터 개인 취향 맞춤 스타일까지
뭐든 말씀하시면 최고의 추천을 해드려요!

특별한 날 준비하시나요? 아니면 평소 입을 옷을 찾으세요?
언제든 편하게 물어보세요!""",

            """환영합니다! 패션 상담사예요!

손님만을 위한 특별한 코디를 준비해드릴게요.
체형, 취향, 상황에 딱 맞는 스타일링이 저희 전문이거든요!

어떤 옷 관련 고민이나 궁금한 점이 있으시면
부담 없이 얘기해주세요!""",

            """안녕하세요! 개인 맞춤 스타일리스트입니다!

오늘도 멋진 하루를 위한 완벽한 코디를 찾아드릴게요!
상황별, 취향별, 체형별 맞춤 추천이 가능해요.

지금 어떤 옷차림을 고민하고 계신가요?
무엇이든 편하게 물어보세요!""",

            """반갑습니다! 패션 컨설턴트예요!

손님의 매력을 최대한 살릴 수 있는 코디를
정성껏 추천해드릴게요!

캐주얼, 포멀, 파티룩 등 어떤 스타일이든
언제나 준비되어 있습니다!

오늘 어떤 도움이 필요하신가요?"""
        ]

        # 랜덤하게 인사말 응답 선택
        greeting_response = random.choice(greeting_responses)

        state["messages"].append(AIMessage(content=greeting_response))
        return state

    def ask_clarification(self, state: AgentState) -> AgentState:
        questions = state["clarification_questions"]
        missing_tpo = state.get("missing_tpo", [])
        identified_tpo = state.get("identified_tpo", {})
        accumulated_tpo = state.get("accumulated_tpo", {})

        # TPO 정보가 충분한 경우 (2개 이상) 스타일/색상 선호도 질문으로 변경
        collected_tpo_count = sum(1 for value in accumulated_tpo.values() if value and value not in ["null", "정보없음", "", None])

        if collected_tpo_count >= 2:
            # TPO 정보가 충분한 경우 - 스타일/색상 선호도 질문
            clarification_response = "**어머, 손님! 더 정확한 스타일링을 위해 마지막으로 몇 가지만 더 알려주세요**\n\n"

            clarification_response += "**💭 마지막으로 알려주세요:**\n"
            clarification_response += "- 선호하는 색상이나 피하고 싶은 색상이 있나요?\n"
            clarification_response += "- 어떤 스타일을 좋아하시나요? (예: 미니멀, 캐주얼, 클래식, 트렌디 등)\n"
            clarification_response += "- 특별히 입고 싶은 아이템이나 피하고 싶은 아이템이 있나요?\n\n"
            clarification_response += "**없으시다면 '추천해줘' 또는 '바로 추천'이라고 말씀해주세요!**\n"
            clarification_response += "**손님만의 완벽한 코디를 위해 답변해주시면 됩니다!**"
        else:
            # TPO 정보가 부족한 경우 - 기존 로직
            clarification_response = "**어머, 손님! 더 정확한 스타일링을 위해 몇 가지만 더 알려주세요**\n\n"

            # 이미 파악된 TPO 정보 표시
            if any(identified_tpo.values()):
                clarification_response += "**지금까지 파악한 정보:**\n"
                if identified_tpo.get("time"):
                    clarification_response += f"시간: {identified_tpo['time']}\n"
                if identified_tpo.get("place"):
                    clarification_response += f"장소: {identified_tpo['place']}\n"
                if identified_tpo.get("occasion"):
                    clarification_response += f"상황: {identified_tpo['occasion']}\n"
                clarification_response += "\n"

            # 부족한 TPO 정보를 한국어로 명확하게 안내
            if missing_tpo:
                missing_info_kr = {
                    "time": "시간",
                    "place": "장소",
                    "occasion": "상황"
                }
                missing_labels = [missing_info_kr.get(item, item) for item in missing_tpo]
                clarification_response += f"**🔍 부족한 정보: {', '.join(missing_labels)} 정보가 필요해요!**\n\n"

            # 구체적인 질문
            clarification_response += "**💭 추가로 알려주세요:**\n"
            for i, question in enumerate(questions, 1):
                clarification_response += f"{i}. {question}\n"

            clarification_response += "\n**손님만의 완벽한 코디를 위해 답변해주시면 됩니다!**"

        state["messages"].append(AIMessage(content=clarification_response))
        return state

    def ask_confirmation(self, state: AgentState) -> AgentState:
        identified_tpo = state.get("identified_tpo", {})
        confirmation_message = state.get("confirmation_message", "")

        confirmation_response = f"""**추천 준비 완료!**

파악된 상황:
"""

        if identified_tpo.get("time"):
            confirmation_response += f" **시간**: {identified_tpo['time']}\n"
        if identified_tpo.get("place"):
            confirmation_response += f" **장소**: {identified_tpo['place']}\n"
        if identified_tpo.get("occasion"):
            confirmation_response += f" **상황**: {identified_tpo['occasion']}\n"

        confirmation_response += f"""
**추가 정보가 있으시다면 알려주세요:**
- 선호하는 스타일이나 색상
- 예산대
- 피하고 싶은 아이템이나 색상
- 체형이나 개인적 특성

**바로 추천받고 싶으시다면 "추천해줘" 또는 "바로 추천" 이라고 말씀해주세요!**
"""

        state["messages"].append(AIMessage(content=confirmation_response))
        return state

    def check_confirmation(self, state: AgentState) -> AgentState:
        user_message = state["messages"][-1].content if state["messages"] else ""

        # 바로 추천 진행 키워드 확인
        proceed_keywords = [
            "추천해줘", "바로 추천", "추천", "진행", "계속", "바로", "ok", "좋아", "괜찮아"
        ]

        if any(keyword in user_message for keyword in proceed_keywords):
            state["is_confirmed"] = True
        else:
            # 추가 정보로 처리하여 다시 분석
            state["is_confirmed"] = True

        return state
    
    def check_selection(self, state: AgentState) -> AgentState:
        """사용자의 선택 메시지를 분석"""
        user_message = state["messages"][-1].content if state["messages"] else ""
        
        print(f"DEBUG - Checking selection for: '{user_message}'")
        
        # 선택 번호 추출 시도
        selection_number = self._extract_selection_number(user_message)
        
        if selection_number:
            state["has_selection"] = True
            state["selected_recommendation"] = selection_number
            print(f"DEBUG - Found selection number: {selection_number}")
        else:
            # 긍정적인 반응인지 확인
            positive_keywords = ["좋아", "괜찮", "맘에", "마음에", "선택", "정했", "정할게", "정하겠"]
            if any(keyword in user_message for keyword in positive_keywords):
                state["has_selection"] = True
                state["selected_recommendation"] = "general_positive"
                print(f"DEBUG - Found positive selection")
            else:
                state["has_selection"] = False
                print(f"DEBUG - No selection found")
        
        return state
    
    def _extract_selection_number(self, message):
        """메시지에서 선택 번호 추출"""
        import re
        
        # 숫자 + 번 패턴
        number_pattern = r'(\d+)번'
        match = re.search(number_pattern, message)
        if match:
            return int(match.group(1))
        
        # 한글 숫자 패턴
        korean_numbers = {
            "첫": 1, "두": 2, "세": 3, "네": 4, "다섯": 5,
            "첫번째": 1, "두번째": 2, "세번째": 3, "네번째": 4, "다섯번째": 5
        }
        
        for korean, num in korean_numbers.items():
            if korean in message:
                return num
        
        return None
    
    def process_selection(self, state: AgentState) -> AgentState:
        """선택 처리 및 완료 메시지"""
        selected_recommendation = state.get("selected_recommendation")
        
        print(f"DEBUG - Processing selection: {selected_recommendation}")
        
        if selected_recommendation == "general_positive":
            selection_response = """
**선택해주셔서 감사합니다!**

추천드린 스타일로 멋진 하루 보내세요!

**다른 상황을 위한 새로운 추천이 필요하시면 언제든 말씀해주세요!**
- "회사 미팅용 옷 추천해줘"
- "주말 친구 만날 때 입을 옷"
- "결혼식 참석할 때 옷차림"

새로운 TPO 상황을 알려주시면 맞춤 추천을 드리겠습니다!
"""
        elif isinstance(selected_recommendation, int):
            selection_response = f"""
**{selected_recommendation}번 추천을 선택해주셔서 감사합니다!**

훌륭한 선택이네요! 그 스타일로 멋진 하루 보내세요!

**다른 상황을 위한 새로운 추천이 필요하시면 언제든 말씀해주세요!**
- "회사 미팅용 옷 추천해줘"  
- "주말 친구 만날 때 입을 옷"
- "결혼식 참석할 때 옷차림"

새로운 TPO 상황을 알려주시면 맞춤 추천을 드리겠습니다!
"""
        else:
            selection_response = """
**감사합니다!**

새로운 상황을 위한 옷 추천이 필요하시면 언제든 말씀해주세요!
"""
        
        # 이전 추천 상태만 클리어 (히스토리는 유지)
        state["waiting_for_selection"] = False
        state["last_recommendations"] = []

        # 대화 히스토리는 유지하여 맥락 보존
        
        # 완료 메시지 설정
        state["messages"].append(AIMessage(content=selection_response))
        
        return state
    
    def check_feedback(self, state: AgentState) -> AgentState:
        """사용자의 피드백 메시지를 분석하여 개선점 파악"""
        user_message = state["messages"][-1].content if state["messages"] else ""
        recent_history = state.get("recent_history", [])
        
        # 이전 추천 기록이 있는지 확인
        has_previous_recommendations = False
        for conv in reversed(recent_history):
            if "추천" in conv.get("user_input", "") or "코디" in conv.get("user_input", ""):
                has_previous_recommendations = True
                break
        
        if not has_previous_recommendations:
            state["has_feedback"] = False
            return state
            
        # 피드백 분석 프롬프트
        history_context = ""
        if recent_history:
            history_context = "\n이전 대화 내역:\n"
            for i, conv in enumerate(recent_history, 1):
                history_context += f"{i}. {conv.get('message_content', conv.get('user_input', ''))}\n"
        
        prompt = f"""
        사용자의 피드백 메시지를 분석하여 이전 추천의 어떤 부분을 개선해야 하는지 파악하세요.
        
        {history_context}
        현재 피드백 메시지: {user_message}
        
        다음 기준으로 피드백을 분석하세요:
        
        
        **피드백 유형 분석:**
        - 스타일 관련: "너무 격식적", "너무 캐주얼", "좀 더 트렌디하게" 등
        - 색상 관련: "색깔이 별로", "밝은 색상", "어두운 색상" 등  
        - 아이템 관련: "셔츠 말고", "진 빼고", "다른 신발" 등
        - 상황 관련: "좀 더 편하게", "좀 더 정중하게" 등
        - 체형 관련: "너무 타이트", "너무 루즈" 등
        
        JSON 형식으로 응답하세요:
        {{
            "has_feedback": true/false,
            "feedback_type": "스타일/색상/아이템/상황/체형/기타",
            "specific_dislikes": ["구체적으로 싫어하는 요소들"],
            "improvement_requests": ["개선 요청 사항들"],
            "style_direction": "원하는 스타일 방향"
        }}
        """
        
        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                max_tokens=800,
                timeout=20
            )
            
            response_text = response.choices[0].message.content.strip()
            if response_text.startswith('```json'):
                response_text = response_text[7:-3].strip()
            elif response_text.startswith('```'):
                response_text = response_text[3:-3].strip()
            
            feedback_analysis = json.loads(response_text)
            state["has_feedback"] = feedback_analysis["has_feedback"]
            state["feedback_analysis"] = feedback_analysis
            
        except Exception as e:
            print(f"피드백 분석 오류: {e}")
            state["has_feedback"] = False
            state["feedback_analysis"] = {}
        
        return state
    
    def process_feedback(self, state: AgentState) -> AgentState:
        """피드백을 바탕으로 선호도와 제외 조건을 업데이트"""
        feedback_analysis = state.get("feedback_analysis", {})
        
        if not feedback_analysis.get("has_feedback", False):
            return state
        
        # 피드백 정보를 state에 추가하여 다음 추천시 반영
        state["feedback_constraints"] = {
            "dislikes": feedback_analysis.get("specific_dislikes", []),
            "improvements": feedback_analysis.get("improvement_requests", []),
            "style_direction": feedback_analysis.get("style_direction", ""),
            "feedback_type": feedback_analysis.get("feedback_type", "기타")
        }
        
        # 사용자에게 피드백 접수 확인 메시지
        feedback_response = f"""
**피드백을 확인했습니다!**

**분석된 피드백:**
- 타입: {feedback_analysis.get('feedback_type', '기타')}
- 개선 방향: {feedback_analysis.get('style_direction', '조정 중')}

**반영 사항:**
"""
        
        dislikes = feedback_analysis.get("specific_dislikes", [])
        if dislikes:
            feedback_response += f"제외할 요소: {', '.join(dislikes)}\n"
            
        improvements = feedback_analysis.get("improvement_requests", [])
        if improvements:
            feedback_response += f"개선 요청: {', '.join(improvements)}\n"
        
        feedback_response += "\n**새로운 추천을 준비하고 있습니다...**"
        
        # 피드백 처리 완료 표시
        print("피드백을 바탕으로 새로운 추천 생성 중...")
        
        return state
    
    def manage_history(self, state: AgentState) -> AgentState:
        current_message = state["messages"][-1].content if state["messages"] else ""

        # 현재 대화를 히스토리에 추가
        conversation_entry = {
            "user_input": current_message,
            "timestamp": "현재",
            "tpo_info": state.get("identified_tpo", {}),
            "user_preferences": state.get("user_preferences", {})
        }

        self.conversation_history.append(conversation_entry)

        # 최근 10개까지 유지하고 나머지는 요약 (더 많은 맥락 유지)
        if len(self.conversation_history) > 10:
            # 오래된 대화들을 요약
            old_conversations = self.conversation_history[:-10]

            summary_prompt = f"""
            다음 이전 대화들을 요약해주세요:
            {json.dumps(old_conversations, ensure_ascii=False, indent=2)}

            다음 정보들을 중심으로 요약하세요:
            1. 사용자의 패션 선호도 (스타일, 색상, 브랜드 등)
            2. 자주 언급되는 상황이나 장소 (TPO 패턴)
            3. 체형이나 개인적 특성
            4. 피드백이나 제외 요청 사항
            5. 반복되는 요청 패턴

            간결하게 핵심만 요약하세요.
            """

            try:
                response = self.client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": summary_prompt}],
                    temperature=0.4,
                max_tokens=800,
                timeout=20
                )

                state["history_summary"] = response.choices[0].message.content

            except Exception as e:
                print(f"히스토리 요약 오류: {e}")
                state["history_summary"] = "이전 대화 요약 실패"

            # 최근 10개만 보관
            self.conversation_history = self.conversation_history[-10:]

        state["recent_history"] = self.conversation_history
        state["conversation_history"] = self.conversation_history

        return state
    
    def analyze_preferences(self, state: AgentState) -> AgentState:
        user_message = state["messages"][-1].content if state["messages"] else ""
        recent_history = state.get("recent_history", [])
        history_summary = state.get("history_summary", "")
        user_info = state.get("user_info", {})

        # 전용 TPO 테이블에서 기존 정보 복원
        if not state.get("accumulated_tpo") or not any(v and v != "정보없음" for v in state.get("accumulated_tpo", {}).values()):
            try:
                db_tpo = self.load_tpo_from_db()
                if db_tpo:
                    state["accumulated_tpo"] = db_tpo.copy()
                    print(f"🔄 analyze_preferences에서 TPO 전용 테이블에서 복원: {db_tpo}")
            except Exception as e:
                print(f"TPO 테이블 복원 실패: {e}")
        
        # 사용자 정보 컨텍스트 생성
        user_context = ""
        if user_info:
            user_context = f"""
사용자 기본 정보:
- 이름: {user_info.get('name', '알 수 없음')}
- 성별: {user_info.get('gender', '알 수 없음')}
- 나이: {user_info.get('age', '알 수 없음')}세
- 주소: {user_info.get('address', '알 수 없음')}

"""
        
        history_context = ""
        if history_summary:
            history_context += f"이전 대화 요약: {history_summary}\n\n"

        if recent_history:
            history_context += "최근 대화 내역:\n"
            for i, conv in enumerate(recent_history[:-1], 1):  # 현재 메시지 제외
                history_context += f"{i}. 사용자: {conv.get('message_content', conv.get('user_input', ''))}\n"
                # TPO 정보가 있으면 추가
                if conv.get('tpo_info'):
                    tpo_info = conv['tpo_info']
                    if any(tpo_info.values()):
                        history_context += f"   TPO: {tpo_info}\n"
                # 선호도 정보가 있으면 추가
                if conv.get('user_preferences'):
                    prefs = conv['user_preferences']
                    if prefs.get('style_preference') or prefs.get('colors'):
                        history_context += f"   선호도: {prefs}\n"
            history_context += "\n"
        
        # 기존에 분석된 시간 정보 추가
        existing_tpo_context = ""
        accumulated_tpo = state.get("accumulated_tpo", {})
        if accumulated_tpo.get("time") and accumulated_tpo.get("time") != "정보없음":
            existing_tpo_context = f"""

        **이미 확정된 TPO 정보 (변경하지 말고 그대로 사용):**
        - Time(시간): {accumulated_tpo.get("time")} (이미 분석 완료 - 절대 변경 금지)
        - Place(장소): {accumulated_tpo.get("place", "분석 필요")}
        - Occasion(상황): {accumulated_tpo.get("occasion", "분석 필요")}
        """

        prompt = f"""
        패션 감각이 없어서 자신의 패션 취향을 알고자 하는 타겟층을 위한 TPO 기반 분석을 수행하세요.

        {user_context}{history_context}{existing_tpo_context}

        **전체 대화 맥락을 고려한 분석:**
        - 이전 대화에서 언급된 레스토랑, 데이트 등의 정보도 함께 고려해주세요
        - 사용자가 추가 정보를 제공하는 경우 기존 정보와 연결해서 분석해주세요

        현재 사용자 메시지: {user_message}

        **TPO 우선순위 분석:**
        1. Time(시간): 언제 입을지 - 평일/주말, 아침/점심/저녁, 하루종일 등
        2. Place(장소): 어디서 입을지 - 실내/야외, 회사/학교/카페/식당/공원 등
        3. Occasion(상황): 무엇을 할 때 입을지 - 데이트/미팅/파티/운동/쇼핑/산책/공부/스터디/독서/업무/일/만남 등

        **시간 키워드 매핑 (정확히 따라야 함):**
        **구체적 시간대 (우선):**
        - "새벽", "새벽녘", "새벽에" → "새벽"
        - "아침", "오전", "모닝", "아침에", "오전에" → "아침"
        - "점심", "점심시간", "점심때", "낮", "정오", "12시" → "점심"
        - "오후", "애프터눈", "오후시간" → "오후"
        - "저녁", "밤", "나이트", "저녁시간", "디너", "8시", "9시", "저녁 8시", "토요일 저녁", "주말 저녁" → "저녁"
        - "심야", "늦은밤", "새벽전" → "심야"

        **구체적 시간과 함께 언급된 경우:**
        - "토요일 저녁", "주말 저녁", "저녁 8시", "오후 2시" 등 구체적 시간이 있으면 해당 시간대로 분류

        **불명확한 시간 (명확화 필요):**
        - "내일", "이따", "나중에", "하루종일", "온종일", "종일" (단, 구체적 시간과 함께 언급되지 않은 경우) → "정보없음"

        **중요 규칙:** 구체적 시간대가 명시되지 않으면 "정보없음"으로 처리하여 사용자에게 명확화 요청
        
        **Occasion 키워드 매핑 (정확히 따라야 함):**
        - "공부", "스터디", "독서", "혼자 공부", "공부하러", "공부할" → "공부"
        - "데이트", "소개팅", "연인", "애인" → "데이트"
        - "미팅", "회의", "업무", "일", "비즈니스" → "업무"
        - "운동", "헬스", "요가", "필라테스", "조깅" → "운동"
        - "쇼핑", "구매", "장보기" → "쇼핑"
        - "산책", "걷기", "여행", "나들이" → "여가"
        - "파티", "모임", "만남", "약속" → "사교"

        **추가 고려사항:**
        - 날씨 정보 (장소 이동시 목적지 날씨 고려)
        - 사용자 체형 정보 (BMI 기준으로 추후 스타일 팁 제공)
        - 명시되지 않은 정보는 합리적인 기본값 설정
        - "알아서", "적당히" 등은 "중간"으로 처리
        - "혼자"는 개인적 활동을 의미하므로 occasion 분석에 포함
        
        JSON 형식으로 응답하세요:
        {{
            "tpo_analysis": {{
                "time": "추출된 시간 정보 또는 적절한 기본값",
                "place": "추출된 장소 정보 또는 적절한 기본값",
                "occasion": "추출된 상황 정보 또는 적절한 기본값"
            }},
            "weather_requirements": {{
                "destination": "이동할 장소 (있는 경우)",
                "indoor_outdoor": "실내/야외/둘다",
                "season_preference": "봄/여름/가을/겨울 또는 '현재'"
            }},
            "user_preferences": {{
                "gender": "남성/여성/무관",
                "budget": "저렴/중간/고급",
                "colors": ["선호색상 또는 TPO에 맞는 기본색상"],
                "style_preference": "미니멀/클래식/트렌디/캐주얼/포멀/댄디 등",
                "age_group": "연령대 (명시되면 사용)"
            }},
            "body_info": {{
                "body_type": "마른형/보통/통통 또는 null",
                "height": "키 정보 또는 null",
                "weight": "체중 정보 또는 null",
                "bmi_category": "저체중/정상/과체중/비만 또는 null"
            }}
        }}
        """
        
        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                max_tokens=800,
                timeout=20
            )
            
            response_text = response.choices[0].message.content.strip()
            # JSON 블록 마크다운 제거
            if response_text.startswith('```json'):
                response_text = response_text[7:-3].strip()
            elif response_text.startswith('```'):
                response_text = response_text[3:-3].strip()
            
            analysis_result = json.loads(response_text)
            
            # TPO 분석 결과와 누적된 정보 병합
            analyzed_tpo = analysis_result.get("tpo_analysis", {})
            accumulated_tpo = state.get("accumulated_tpo", {})
            previous_tpo = state.get("tpo_analysis", {})

            # 명시적 시간 변경 요청 감지
            user_message = state.get("messages", [])[-1].content if state.get("messages") else ""
            explicit_time_change_detected = False
            new_explicit_time = None

            # 명시적 시간 변경 패턴 감지
            time_change_patterns = [
                r"시간은?\s*(\S+?)(?:이야|야|다|이다)",
                r"(\S+?)이?[이가]?\s*아니라\s*(\S+?)(?:이야|야|다|이다)",
                r"(?:시간|때)를?\s*(\S+?)로?\s*(?:바꿔|변경|수정|해)",
                r"(\S+?)(?:이야|야|다|이다)(?:\s*시간)?",
                r"(\S+?)시간이야",
                r"(\S+?)로?\s*(?:바꿔|변경|수정)(?:해|줘)?",
                r"시간\s*(?:은|를)?\s*(\S+?)로?\s*(?:해|하|변경|수정)(?:해|줘)?"
            ]

            for pattern in time_change_patterns:
                import re
                match = re.search(pattern, user_message)
                if match:
                    if len(match.groups()) >= 2:  # "A 아니라 B" 패턴
                        new_explicit_time = match.group(2)
                    else:  # 단일 시간 지정
                        new_explicit_time = match.group(1)

                    # 시간 키워드 매핑 (조사 제거)
                    def clean_time_keyword(keyword):
                        # 조사 제거 ('을', '를', '로', '으로' 등)
                        import re
                        return re.sub(r'[을를로으]?$', '', keyword)

                    time_mapping = {
                        "아침": "아침", "오전": "아침", "모닝": "아침",
                        "점심": "점심", "정오": "점심", "낮": "점심",
                        "오후": "오후", "애프터눈": "오후",
                        "저녁": "저녁", "밤": "저녁", "나이트": "저녁",
                        "심야": "심야", "새벽": "새벽",
                        "하루종일": "하루종일", "온종일": "하루종일", "종일": "하루종일"
                    }

                    # 조사 제거 후 매핑
                    cleaned_time = clean_time_keyword(new_explicit_time)

                    mapped_time = time_mapping.get(cleaned_time, time_mapping.get(new_explicit_time, new_explicit_time))
                    if mapped_time in ["아침", "점심", "오후", "저녁", "심야", "새벽", "하루종일"]:
                        explicit_time_change_detected = True
                        analyzed_tpo["time"] = mapped_time
                        print(f"🎯 명시적 시간 변경 감지: '{new_explicit_time}' (cleaned: '{cleaned_time}') → '{mapped_time}'")
                        break

            # 일반 시간 변경 감지
            current_time = analyzed_tpo.get("time")
            previous_time = previous_tpo.get("time", "정보없음")
            time_changed = False

            if current_time and current_time != "null" and current_time != "정보없음":
                if previous_time != "정보없음" and current_time != previous_time:
                    time_changed = True
                    print(f"🕐 시간 변경 감지: {previous_time} → {current_time}")
                    # send_stream이 있으면 사용 (선택적)
                    if hasattr(self, 'send_stream') and self.send_stream:
                        self.send_stream(f"시간이 {previous_time}에서 {current_time}로 변경되었습니다. 새로운 추천을 준비합니다.")

            # 누적된 TPO 정보를 우선 사용하되, 시간이 변경된 경우는 새 시간 적용
            merged_tpo = {}
            for key in ["time", "place", "occasion"]:
                if key == "time":
                    # 명시적 시간 변경이 감지된 경우 새 시간을 우선 적용
                    if explicit_time_change_detected:
                        merged_tpo[key] = analyzed_tpo.get(key, "정보없음")
                        print(f"⚡ 명시적 시간 변경 적용: {merged_tpo[key]}")
                        time_changed = True  # 변경 플래그 설정
                    # 시간의 경우 accumulated_tpo를 절대 우선으로 사용 (명시적 변경 요청이 아닌 한)
                    elif accumulated_tpo.get(key) and accumulated_tpo.get(key) != "정보없음":
                        merged_tpo[key] = accumulated_tpo.get(key)  # 기존 시간 정보 절대 보존
                        print(f"🔒 기존 시간 정보 절대 보존: {accumulated_tpo.get(key)} (새 분석 무시)")
                        # 시간 변경 감지를 위해 current_time도 기존 값으로 설정
                        current_time = accumulated_tpo.get(key)
                    else:
                        new_time_value = analyzed_tpo.get(key, "정보없음")
                        # "내일"이 포함된 메시지에서 구체적 시간이 없으면 명확화 요청
                        user_message = state.get("messages", [])[-1].content if state.get("messages") else ""
                        if "내일" in user_message and new_time_value in ["정보없음", "null", "하루종일"]:
                            print(f"🚫 '내일' 키워드 발견하지만 구체적 시간 없음, 명확화 요청")
                            # 구체적 시간을 요청하기 위해 명확화 필요로 설정
                            state["needs_clarification"] = True
                            state["missing_tpo"] = ["time"]
                            state["clarification_questions"] = ["아침, 점심, 저녁 중 언제 데이트하실 예정인가요?"]
                            return state
                        merged_tpo[key] = new_time_value
                        print(f"🆕 새로운 시간 정보 적용: {new_time_value}")
                else:
                    # place와 occasion은 accumulated_tpo를 우선적으로 사용하여 기존 정보 보존
                    existing_value = accumulated_tpo.get(key)
                    new_value = analyzed_tpo.get(key, "정보없음")

                    if existing_value and existing_value != "정보없음":
                        merged_tpo[key] = existing_value
                        print(f"🔒 기존 {key} 정보 보존: {existing_value}")
                    elif new_value and new_value != "정보없음":
                        merged_tpo[key] = new_value
                        print(f"🆕 새로운 {key} 정보 적용: {new_value}")
                    else:
                        merged_tpo[key] = "정보없음"

            # 시간 변경 시 이전 추천 무효화
            if time_changed:
                state["previous_recommendations"] = []  # 이전 추천 초기화
                state["recommendation_count"] = 0  # 추천 카운트 초기화
                # send_stream이 있으면 사용 (선택적)
                if hasattr(self, 'send_stream') and self.send_stream:
                    self.send_stream("시간 변경으로 인해 완전히 새로운 스타일로 추천해드립니다!")

            state["tpo_analysis"] = merged_tpo
            state["accumulated_tpo"] = merged_tpo.copy()  # accumulated_tpo도 업데이트
            state["time_changed"] = time_changed  # 시간 변경 플래그 저장

            # 업데이트된 TPO 정보를 전용 테이블에 저장
            self.save_tpo_to_db(merged_tpo)
            print(f"최종 TPO 분석 결과: {merged_tpo}")
            if time_changed:
                print("⚡ 시간 변경으로 인한 새로운 추천 모드 활성화")
            state["weather_requirements"] = analysis_result.get("weather_requirements", {})
            state["user_preferences"] = analysis_result.get("user_preferences", {})
            state["body_info"] = analysis_result.get("body_info", {})
            
            # 기존 format과의 호환성을 위해 일부 정보 복사
            tpo = state["tpo_analysis"]
            prefs = state["user_preferences"]
            weather_req = state["weather_requirements"]
            
            # 기존 키들 유지 (하위 호환성)
            state["user_preferences"].update({
                "occasion": tpo.get("occasion", "캐주얼"),
                "season": weather_req.get("season_preference", "현재"),
                "body_type": state["body_info"].get("body_type", None)
            })
            
        except Exception as e:
            print(f"선호도 분석 오류: {e}")
            # 기존 accumulated_tpo가 있으면 사용, 없으면 기본값 설정
            accumulated_tpo = state.get("accumulated_tpo", {})
            if accumulated_tpo and any(v and v != "정보없음" for v in accumulated_tpo.values()):
                print(f"선호도 분석 실패, 기존 accumulated_tpo 사용: {accumulated_tpo}")
                state["tpo_analysis"] = accumulated_tpo.copy()
            else:
                # 기본값 설정 - 시간은 반드시 사용자에게 질문
                state["tpo_analysis"] = {
                    "time": "정보없음",  # 시간 정보 필수로 요구
                    "place": "실내",
                    "occasion": "캐주얼"
                }
            state["weather_requirements"] = {
                "destination": None,
                "indoor_outdoor": "실내",
                "season_preference": "현재"
            }
            state["user_preferences"] = {
                "gender": "무관",
                "budget": "중간",
                "colors": ["블랙", "화이트"],
                "style_preference": self._get_user_preferred_style() or "캐주얼",
                "age_group": "20대",
                "occasion": "캐주얼",
                "season": "현재"
            }
            state["body_info"] = {
                "body_type": None,
                "height": None,
                "weight": None,
                "bmi_category": None
            }
        
        return state
    
    def get_weather_context(self, state: AgentState) -> AgentState:
        send_stream = state.get("stream_callback")
        user_info = state.get("user_info", {})
        user_address = user_info.get("address", "")
        weather_requirements = state.get("weather_requirements", {})
        tpo_analysis = state.get("tpo_analysis", {})

        # 회원 주소를 최우선으로 사용
        if user_address:
            if send_stream:
                send_stream(f"🌤️ 회원 주소 기반 실시간 날씨 조회 중... ({user_address})")

            # 실제 날씨 API 호출
            weather_data = self.weather_service.get_weather_from_address(user_address)

            if weather_data:
                # 날씨 데이터 성공적으로 가져온 경우
                temp = weather_data.get('temperature', 20)
                weather_desc = weather_data.get('weather_description', '맑음')
                humidity = weather_data.get('humidity', 50)
                wind_speed = weather_data.get('wind_speed', 0)

                print(f"✅ 실시간 날씨 조회 성공: {temp}°C, {weather_desc}, 습도 {humidity}%")
                if send_stream:
                    send_stream(f"🌡️ 현재 날씨: {temp}°C, {weather_desc} (습도 {humidity}%)")

                # 온도와 날씨 상태에 따른 상세 컨텍스트 생성
                detailed_weather_context = self._create_detailed_weather_context(weather_data, tpo_analysis)
                state["weather_info"] = detailed_weather_context
                state["weather_data"] = weather_data

                if send_stream:
                    # 온도대별 옷차림 안내
                    if temp >= 25:
                        send_stream("☀️ 더운 날씨 - 시원하고 통풍이 좋은 소재 추천")
                    elif temp >= 20:
                        send_stream("🌤️ 따뜻한 날씨 - 가벼운 소재의 옷 추천")
                    elif temp >= 15:
                        send_stream("🌥️ 선선한 날씨 - 가벼운 겉옷 추천")
                    elif temp >= 10:
                        send_stream("🌨️ 쌀쌀한 날씨 - 따뜻한 겉옷 필수")
                    else:
                        send_stream("❄️ 추운 날씨 - 두꺼운 보온 의류 필수")

            else:
                # 날씨 API 실패 시 기본값
                print("⚠️ 실시간 날씨 조회 실패 - 계절 기본값 사용")
                if send_stream:
                    send_stream("⚠️ 실시간 날씨 조회 실패 - 일반적인 계절 기준 적용")
                state["weather_info"] = self._get_seasonal_default_context()
        else:
            # 회원 주소가 없는 경우
            print("⚠️ 회원 주소 정보 없음 - 일반 날씨 기준 적용")
            if send_stream:
                send_stream("⚠️ 주소 정보 없음 - 일반적인 계절 기준 적용")
            state["weather_info"] = self._get_seasonal_default_context()

        return state

    def _create_detailed_weather_context(self, weather_data: Dict, tpo_analysis: Dict) -> str:
        """온도와 날씨 상태에 따른 상세한 의류 추천 컨텍스트 생성"""
        temp = weather_data.get('temperature', 20)
        weather_desc = weather_data.get('weather_description', '맑음')
        humidity = weather_data.get('humidity', 50)
        wind_speed = weather_data.get('wind_speed', 0)
        rainfall = weather_data.get('rainfall', 0)
        city = weather_data.get('city', '현재 지역')

        place = tpo_analysis.get('place', '일반')
        occasion = tpo_analysis.get('occasion', '일반')

        context = f"🌍 {city} 실시간 날씨 정보:\n"
        context += f"• 온도: {temp}°C\n"
        context += f"• 날씨: {weather_desc}\n"
        context += f"• 습도: {humidity}%\n"
        if wind_speed > 0:
            context += f"• 바람: {wind_speed}m/s\n"
        if rainfall > 0:
            context += f"• 강수량: {rainfall}mm\n"

        # 온도별 의류 추천
        context += "\n🌡️ 온도 기반 의류 가이드:\n"
        if temp >= 28:
            context += "• 매우 더움: 린넨, 면 소재 반팔/반바지, 통풍성 좋은 옷\n"
            context += "• 소재: 린넨, 면, 쿨링 원단 추천\n"
        elif temp >= 23:
            context += "• 따뜻함: 반팔, 얇은 긴팔, 가벼운 원피스\n"
            context += "• 소재: 면, 레이온, 얇은 폴리에스터 추천\n"
        elif temp >= 17:
            context += "• 쾌적함: 긴팔 셔츠, 가벼운 가디건, 청바지\n"
            context += "• 소재: 면, 폴리 혼방, 얇은 니트 추천\n"
        elif temp >= 12:
            context += "• 선선함: 니트, 가디건, 자켓 레이어링\n"
            context += "• 소재: 울, 두꺼운 면, 플리스 추천\n"
        elif temp >= 5:
            context += "• 쌀쌀함: 두꺼운 니트, 코트, 따뜻한 바지\n"
            context += "• 소재: 울, 캐시미어, 패딩 추천\n"
        else:
            context += "• 추움: 패딩, 두꺼운 코트, 기모 의류 필수\n"
            context += "• 소재: 다운, 울, 기모, 방풍 소재 추천\n"

        # 날씨 상태별 추가 고려사항
        if "비" in weather_desc or rainfall > 0:
            context += "\n☔ 우천 시 고려사항:\n"
            context += "• 방수/발수 소재 아우터 추천\n"
            context += "• 빠르게 마르는 소재 선택\n"
            context += "• 어두운 색상보다 밝은 색상 안전\n"

        if "눈" in weather_desc:
            context += "\n❄️ 눈 날씨 고려사항:\n"
            context += "• 방수 기능 있는 신발과 바지\n"
            context += "• 미끄럼 방지를 위한 안전한 소재\n"

        if wind_speed >= 7:
            context += "\n💨 강풍 시 고려사항:\n"
            context += "• 바람막이 기능 있는 아우터\n"
            context += "• 너무 헐렁하지 않은 핏 선택\n"

        # 습도별 고려사항
        if humidity >= 70:
            context += "\n💧 높은 습도 고려사항:\n"
            context += "• 흡습, 속건 기능 소재 추천\n"
            context += "• 통풍성 좋은 디자인 선택\n"

        # TPO 장소별 추가 고려사항
        if place == "야외":
            context += f"\n🌳 야외 활동 ({temp}°C 직접 노출):\n"
            context += "• UV 차단 고려\n• 활동성 좋은 핏\n"
        elif place == "실내":
            context += f"\n🏢 실내 활동 (에어컨/난방 고려):\n"
            context += "• 실내외 온도차 고려한 레이어링\n"

        return context

    def _get_seasonal_default_context(self) -> str:
        """계절별 기본 날씨 컨텍스트"""
        from datetime import datetime
        month = datetime.now().month

        if month in [12, 1, 2]:  # 겨울
            return """🌨️ 겨울철 일반 기준:
• 온도: 0-10°C 예상
• 두꺼운 아우터, 니트, 보온 소재 필수
• 레이어드 착장으로 체온 조절"""

        elif month in [3, 4, 5]:  # 봄
            return """🌸 봄철 일반 기준:
• 온도: 10-20°C 예상
• 일교차 큰 계절, 가벼운 겉옷 준비
• 가디건, 얇은 자켓 활용"""

        elif month in [6, 7, 8]:  # 여름
            return """☀️ 여름철 일반 기준:
• 온도: 25-35°C 예상
• 시원하고 통풍성 좋은 소재 필수
• 린넨, 면 등 자연 섬유 추천"""

        else:  # 가을
            return """🍂 가을철 일반 기준:
• 온도: 10-20°C 예상
• 선선한 날씨, 니트와 아우터 시즌
• 따뜻한 색감의 가을 소재 추천"""

    def _create_weather_tpo_context(self, base_weather_context, weather_data, place, indoor_outdoor, has_destination):
        """날씨와 TPO를 결합한 상세 컨텍스트 생성"""
        temp = weather_data.get('temperature', 20)
        weather_desc = weather_data.get('weather_description', '')
        
        context = f"{base_weather_context}\n\n"
        
        # 이동 고려사항
        if has_destination:
            context += f"목적지 이동: {place}로 이동 예정, 이동 시간과 날씨 변화 고려 필요\n"
        
        # 실내/실외 고려사항  
        if indoor_outdoor == "야외":
            context += f"야외 활동: 직접적인 날씨 노출, 온도 {temp}°C에 맞는 보온/통풍 고려\n"
        elif indoor_outdoor == "실내":
            context += f"실내 활동: 에어컨/난방 환경, 실내외 온도 차이 고려한 레이어링\n"
        else:  # 둘다
            context += f"실내외 이동: 실내외 온도차 ({temp}°C 기준) 고려한 탈착 용이한 옷\n"
            
        # 날씨별 추가 팁
        if "비" in weather_desc or "rain" in weather_desc.lower():
            context += "비 예보: 방수/발수 소재나 우산 사용 고려\n"
        elif "바람" in weather_desc or "wind" in weather_desc.lower():
            context += "바람: 바람막이 기능이나 밀착된 핏 고려\n"
        
        return context
    
    def _get_default_weather_context(self, place, indoor_outdoor, season):
        """기본 날씨 컨텍스트 생성 (실시간 날씨 정보가 없을 때)"""
        weather_contexts = {
            "봄": "온화하고 변화가 많은 날씨 (15-20°C). 레이어링이 중요하고 가벼운 아우터 필요",
            "여름": "덥고 습한 날씨 (25-30°C). 통풍성이 좋고 시원한 소재의 옷이 필요", 
            "가을": "선선하고 건조한 날씨 (10-20°C). 따뜻한 색감과 중간 두께의 옷이 적절",
            "겨울": "춥고 건조한 날씨 (0-10°C). 보온성이 높은 두꺼운 옷과 아우터 필요",
            "현재": "현재 계절에 맞는 적절한 온도와 습도 고려"
        }
        
        base_context = weather_contexts.get(season, weather_contexts["현재"])
        
        # 장소와 실내외 정보 추가
        if place and place != "실내":
            base_context += f"\n장소 고려: {place}에 적합한 복장"
            
        if indoor_outdoor == "야외":
            base_context += "\n야외 환경: 날씨 직접 노출 대비"
        elif indoor_outdoor == "실내":  
            base_context += "\n실내 환경: 냉난방 고려한 적정 온도"
        else:
            base_context += "\n실내외 이동: 온도 변화에 대응 가능한 레이어링"
            
        return base_context
    
    def determine_style(self, state: AgentState) -> AgentState:
        tpo_analysis = state.get("tpo_analysis", {})
        preferences = state.get("user_preferences", {})
        
        occasion = tpo_analysis.get("occasion", "캐주얼")
        place = tpo_analysis.get("place", "실내")
        time = tpo_analysis.get("time", "하루종일")

        # 데이터베이스의 사용자 스타일 선호도 우선 사용
        db_style_pref = self._get_user_preferred_style()
        style_pref = db_style_pref or preferences.get("style_preference", "포멀")
        gender = preferences.get("gender", "무관")
        
        # 스타일 데이터베이스 - 각 스타일별 특징과 5-8개 조합
        style_database = self._get_style_combinations_database()
        
        # TPO 기반 스타일 결정
        style_key = self._determine_style_key(occasion, place, time, style_pref, gender)
        selected_style = style_database.get(style_key, style_database["캐주얼_기본"])
        
        state["style_category"] = selected_style["category"]
        state["style_features"] = selected_style["features"] 
        state["style_combinations"] = selected_style["combinations"]
        
        return state
    
    def _determine_style_key(self, occasion, place, time, style_pref, gender):
        """TPO를 기반으로 스타일 키 결정"""
        # 우선순위: Occasion > Place > Style Preference
        
        # 비즈니스/업무 관련
        if occasion in ["미팅", "회의", "업무", "비즈니스"] or place in ["회사", "사무실", "오피스"]:
            if style_pref in ["포멀", "클래식"]:
                return "비즈니스_포멀"
            else:
                return "비즈니스_캐주얼"
        
        # 데이트/만남
        elif occasion in ["데이트", "소개팅", "만남"]:
            if style_pref == "포멀":
                return "데이트_포멀"
            elif style_pref == "미니멀":
                return "데이트_미니멀"
            elif style_pref in ["트렌디", "모던"]:
                return "데이트_트렌디"
            else:
                return "데이트_클래식"
        
        # 파티/이벤트
        elif occasion in ["파티", "이벤트", "축제", "웨딩"]:
            return "파티_글래머"
            
        # 운동/액티브
        elif occasion in ["운동", "스포츠", "헬스", "아웃도어"] or place in ["헬스장", "야외"]:
            return "스포츠_캐주얼"
            
        # 쇼핑/외출
        elif occasion in ["쇼핑", "외출", "나들이"] or place in ["쇼핑몰", "카페", "레스토랑"]:
            if style_pref == "미니멀":
                return "외출_미니멀"
            else:
                return "외출_트렌디"
        
        # 기본 캐주얼 및 기타 스타일
        else:
            if style_pref == "미니멀":
                return "미니멀_기본"
            elif style_pref == "포멀":
                return "포멀_기본"
            elif style_pref == "스트릿":
                return "스트릿_기본"
            elif style_pref in ["클래식", "댄디"]:
                return "캐주얼_클래식"
            else:
                return "캐주얼_기본"
    
    def _get_style_combinations_database(self):
        """각 스타일별 특징과 5-8개 대중적 조합 데이터베이스"""
        return {
            "비즈니스_포멀": {
                "category": "비즈니스 포멀",
                "features": "정장 기반의 전문적이고 신뢰감 있는 스타일. 깔끔하고 단정한 라인이 특징",
                "combinations": [
                    "네이비 정장 + 화이트 셔츠 + 실크 넥타이 + 블랙 구두",
                    "차콜 그레이 정장 + 라이트블루 셔츠 + 스트라이프 넥타이 + 브라운 구두", 
                    "블랙 정장 + 화이트 셔츠 + 솔리드 넥타이 + 블랙 구두",
                    "네이비 블레이저 + 그레이 슬랙스 + 화이트 셔츠 + 로퍼",
                    "미디 그레이 정장 + 핀크 셔츠 + 도트 넥타이 + 블랙 옥스포드",
                    "다크 브라운 정장 + 크림 셔츠 + 브라운 톤 넥타이 + 브라운 윙팁"
                ]
            },
            "비즈니스_캐주얼": {
                "category": "비즈니스 캐주얼",
                "features": "업무 환경에 적합한 편안하면서도 단정한 스타일. 넥타이 없이도 전문적인 인상",
                "combinations": [
                    "네이비 블레이저 + 치노 팬츠 + 화이트 셔츠 + 로퍼",
                    "그레이 니트 + 네이비 치노 + 브라운 벨트 + 브라운 구두",
                    "체크 셔츠 + 카키 치노 + 네이비 블레이저 + 스니커즈",
                    "폴로 셔츠 + 슬랙스 + 가디건 + 로퍼",
                    "옥스포드 셔츠 + 네이비 치노 + 스웨터 + 데크 슈즈",
                    "린넨 셔츠 + 베이지 치노 + 라이트 블레이저 + 로퍼"
                ]
            },
            "미니멀_기본": {
                "category": "미니멀",
                "features": "단순함과 절제를 강조하며 불필요한 색과 디테일을 배제한 스타일. 모노톤, 무채색, 톤온톤의 간결한 실루엣이 특징. 대표적인 브랜드로는 COS가 있으며 고급소재를 사용. 핏은 레귤러 또는 세미 오버핏",
                "combinations": [
                    "셔츠 + 슬랙스",
                    "셔츠 + 청바지",
                    "가디건 + 슬랙스",
                    "가디건 + 청바지",
                    "가디건 + 면바지",
                    "니트 + 면바지",
                    "니트 + 슬랙스",
                    "자켓 + 면바지",
                    "자켓 + 슬랙스",
                    "자켓 + 청바지"
                ]
            },
            "데이트_트렌디": {
                "category": "트렌디 데이트룩", 
                "features": "유행을 반영한 스타일리시한 룩. 개성 있으면서도 매력적인 포인트가 특징",
                "combinations": [
                    "오버핏 셔츠 + 스키니 진 + 첼시 부츠 + 크로스백",
                    "그래픽 티셔츠 + 와이드 팬츠 + 트렌디 스니커즈 + 버킷햇",
                    "니트 조끼 + 화이트 셔츠 + 스키니 팬츠 + 더비 슈즈",
                    "프린트 셔츠 + 블랙 진 + 하이탑 스니커즈 + 스냅백",
                    "레이어드 룩 + 디스트로이드 진 + 부츠 + 스트릿 백",
                    "컬러 블록 니트 + 카고 팬츠 + 트레킹 슈즈 + 아웃도어 백"
                ]
            },
            "데이트_클래식": {
                "category": "클래식 데이트룩",
                "features": "시대를 타지 않는 정통 스타일. 품격 있고 안정감 있는 매력이 포인트",
                "combinations": [
                    "블레이저 + 셔츠 + 치노 팬츠 + 로퍼",
                    "카디건 + 셔츠 + 슬랙스 + 옥스포드 슈즈", 
                    "니트 + 셔츠 + 울 팬츠 + 더비 슈즈",
                    "트렌치 코트 + 니트 + 진 + 첼시 부츠",
                    "피코트 + 셔츠 + 치노 + 로퍼",
                    "스웨터 + 셔츠 + 코듀로이 팬츠 + 브로그 슈즈"
                ]
            },
            "포멀_기본": {
                "category": "포멀",
                "features": "격식 있고 단정한 느낌으로 직장, 행사, 통상적으로 격식을 차려야하는 상황에 적합한 스타일. 수트, 셔츠, 구두, 타이 등 포멀을 나타내는 구조적 아이템이 중심이 됩니다. 레귤러하고 딱 맞는 핏과 카라 디테일이 중요하며 딥 네이비, 블랙, 그레이, 화이트, 딥 브라운 컬러를 주로 사용",
                "combinations": [
                    "수트 + 슬랙스 + 로퍼",
                    "블레이저 + 슬랙스 + 구두"
                ]
            },
            "파티_글래머": {
                "category": "파티 글래머",
                "features": "화려하고 돋보이는 스타일. 특별한 순간을 위한 드레시한 포멀 룩",
                "combinations": [
                    "블랙 수트 + 화이트 셔츠 + 보타이 + 특별한 구두",
                    "벨벳 블레이저 + 블랙 팬츠 + 화려한 셔츠 + 펜던트",
                    "메탈릭 셔츠 + 블랙 슬랙스 + 레더 구두 + 고급 워치",
                    "컬러 수트 + 화이트 셔츠 + 매칭 타이 + 브로그",
                    "새틴 셔츠 + 턱시도 팬츠 + 커머번드 + 오페라 슈즈",
                    "패턴 블레이저 + 블랙 팬츠 + 화이트 셔츠 + 포켓스퀘어"
                ]
            },
            "스포츠_캐주얼": {
                "category": "스포츠 캐주얼",
                "features": "활동적이고 편안한 애슬레져 스타일. 기능성과 스타일을 모두 고려",
                "combinations": [
                    "트레이닝 세트 + 러닝화 + 스포츠 백 + 볼캡",
                    "기능성 티셔츠 + 쇼츠 + 트레이닝화 + 손목밴드",
                    "후드티 + 트레이닝 팬츠 + 스니커즈 + 크로스백",
                    "드라이핏 폴로 + 하프 팬츠 + 운동화 + 선글라스",
                    "집업 자켓 + 레깅스 + 크로스 트레이너 + 스포츠 워치",
                    "탱크탑 + 조거 팬츠 + 러닝화 + 헤드밴드"
                ]
            },
            "외출_미니멀": {
                "category": "외출 미니멀",
                "features": "일상 외출에 적합한 깔끔하고 심플한 스타일. 편안함과 세련됨의 조화",
                "combinations": [
                    "화이트 티셔츠 + 블랙 진 + 화이트 스니커즈 + 토트백",
                    "베이직 니트 + 치노 팬츠 + 캔버스 신발 + 백팩",
                    "무지 셔츠 + 데님 + 심플 로퍼 + 크로스백",
                    "단색 후드티 + 조거 팬츠 + 미니멀 스니커즈 + 힙색",
                    "라운드 티셔츠 + 카고 팬츠 + 플랫폼 스니커즈 + 에코백",
                    "오버핏 니트 + 와이드 진 + 플랫 슈즈 + 숄더백"
                ]
            },
            "외출_트렌디": {
                "category": "외출 트렌디",
                "features": "최신 트렌드를 반영한 스트릿 스타일. 개성 있고 젊은 감각의 룩",
                "combinations": [
                    "오버사이즈 티셔츠 + 와이드 진 + 청키 스니커즈 + 버킷햇",
                    "크롭 후드티 + 하이웨스트 팬츠 + 플랫폼 신발 + 슬링백",
                    "그래픽 스웨터 + 레더 팬츠 + 컴뱃 부츠 + 체인백",
                    "유니크 프린트 셔츠 + 카고 쇼츠 + 다드 스니커즈 + 웨이스트백",
                    "컬러풀 니트 + 스키니 진 + 하이탑 + 스트릿 백팩",
                    "레이어드 탑 + 플리츠 스커트 + 마틴 부츠 + 체크 재킷"
                ]
            },
            "캐주얼_기본": {
                "category": "기본 캐주얼",
                "features": "일상적이고 편안한 분위기, 가장 범용적으로 활용되는 스타일. 격식을 차리지 않는 차림으로 생활전반에 걸쳐 입기에 부담이 되지 않고 적절한 옷. 데님, 티셔츠, 후디, 스니커즈 등 활동성 중심이며 컬러는 밝거나 무난한 톤이 많습니다. 핏은 세미 오버핏, 오버핏이 특징",
                "combinations": [
                    "체크셔츠 + 청바지",
                    "체크셔츠 + 면바지",
                    "프린팅 티셔츠 + 청바지",
                    "프린팅 티셔츠 + 면바지",
                    "프린팅 티셔츠 + 스웻팬츠",
                    "후디 + 청바지",
                    "후디 + 면바지",
                    "후디 + 스웻팬츠",
                    "맨투맨 + 청바지",
                    "맨투맨 + 면바지",
                    "맨투맨 + 스웻팬츠"
                ]
            },
            "캐주얼_클래식": {
                "category": "캐주얼 클래식", 
                "features": "전통적이고 품위 있는 일상복. 정제되면서도 편안한 클래식 룩",
                "combinations": [
                    "체크 셔츠 + 치노 팬츠 + 로퍼 + 가죽 벨트",
                    "니트 조끼 + 셔츠 + 울 팬츠 + 더비 슈즈",
                    "카디건 + 티셔츠 + 진 + 옥스포드 신발",
                    "폴로 셔츠 + 버뮤다 쇼츠 + 보트 슈즈 + 가죽 워치",
                    "트위드 자켓 + 니트 + 슬랙스 + 브로그 슈즈",
                    "린넨 셔츠 + 면 팬츠 + 에스파드류 + 스트로 햇"
                ]
            },
            "데이트_포멀": {
                "category": "포멀 데이트룩",
                "features": "격식 있고 세련된 데이트 스타일. 품격과 우아함을 강조하는 정장 기반 룩",
                "combinations": [
                    "네이비 블레이저 + 화이트 셔츠 + 그레이 슬랙스",
                    "차콜 수트 + 라이트 블루 셔츠 + 네이비 타이",
                    "더블브레스트 블레이저 + 화이트 셔츠 + 네이비 치노",
                    "블랙 터틀넥 + 그레이 블레이저 + 블랙 슬랙스",
                    "화이트 셔츠 + 베스트 + 네이비 팬츠",
                    "캐시미어 니트 + 울 코트 + 블랙 슬랙스"
                ]
            },
            "스트릿_기본": {
                "category": "스트릿",
                "features": "힙합, 스케이트와 같은 개성이 강한 스타일. 오버사이즈, 그래픽, 로고 플레이, 카고 디테일, 워싱 등 스트릿한 디테일이 들어가는 것이 특징. 와이드한 핏이 큰 특징이며 모자나 가방을 빈티지하게 가져가는 추세. 밀리터리 패턴도 자주 활용",
                "combinations": [
                    "티셔츠 + 반바지",
                    "티셔츠 + 청바지",
                    "티셔츠 + 면바지(카고디테일)",
                    "바람막이 + 나일론 팬츠",
                    "바람막이 + 반바지",
                    "후디 + 청바지",
                    "후디 + 면바지(카고디테일)",
                    "후디 + 반바지"
                ]
            }
        }
    
    def generate_recommendations(self, state: AgentState) -> AgentState:
        send_stream = state.get("stream_callback")

        if send_stream:
            send_stream("최종 추천 생성 시작...")

        preferences = state["user_preferences"]
        weather = state["weather_info"]
        style_category = state["style_category"]
        style_features = state.get("style_features", "")
        style_combinations = state.get("style_combinations", [])

        # TPO와 체형 정보 수집
        tpo_analysis = state.get("tpo_analysis", {})
        body_info = state.get("body_info", {})
        feedback_constraints = state.get("feedback_constraints", {})

        # 상황 변경 감지 및 적응형 추천 로직
        previous_tpo = getattr(self, '_previous_tpo', {})
        current_tpo = {
            'time': tpo_analysis.get('time', '정보없음'),
            'place': tpo_analysis.get('place', '정보없음'),
            'occasion': tpo_analysis.get('occasion', '정보없음')
        }

        situation_changed = self._detect_situation_change(previous_tpo, current_tpo)
        if situation_changed and send_stream:
            changed_elements = []
            if previous_tpo.get('time') != current_tpo.get('time'):
                changed_elements.append(f"시간: {previous_tpo.get('time', '없음')} → {current_tpo.get('time')}")
            if previous_tpo.get('place') != current_tpo.get('place'):
                changed_elements.append(f"장소: {previous_tpo.get('place', '없음')} → {current_tpo.get('place')}")
            if previous_tpo.get('occasion') != current_tpo.get('occasion'):
                changed_elements.append(f"상황: {previous_tpo.get('occasion', '없음')} → {current_tpo.get('occasion')}")

            if changed_elements:
                send_stream(f"🔄 상황 변경 감지! {', '.join(changed_elements)}")
                send_stream("변경된 상황에 맞는 새로운 추천을 생성합니다...")

        # 현재 TPO 저장 (다음 추천을 위해)
        self._previous_tpo = current_tpo.copy()

        if send_stream:
            send_stream("TPO 정보 종합 분석 중...")
            time_info = current_tpo['time']
            place_info = current_tpo['place']
            occasion_info = current_tpo['occasion']
            send_stream(f"확정된 TPO: 시간({time_info}), 장소({place_info}), 상황({occasion_info})")

        # MySQL에서 최근 대화 히스토리 가져오기 (상한 10개)
        if send_stream:
            send_stream("이전 대화 기록 분석 중...")
        conversation_history_context = self._get_mysql_conversation_context(limit=10)

        # BMI 기반 체형별 스타일 팁 생성
        if send_stream:
            send_stream("사용자 체형 정보 분석 중...")
        body_style_tips = self._get_body_style_tips(body_info)

        if send_stream and body_info:
            bmi_category = body_info.get("bmi_category", "정보없음")
            send_stream(f"체형 분석 결과: {bmi_category} - 맞춤형 스타일 팁 적용")
        elif send_stream:
            send_stream("체형 정보 없음 - 일반적인 스타일 가이드 적용")

        # 피드백 제약사항 정리
        feedback_context = ""
        if feedback_constraints:
            if send_stream:
                dislikes = feedback_constraints.get('dislikes', [])
                improvements = feedback_constraints.get('improvements', [])
                if dislikes:
                    send_stream(f"이전 피드백 반영: 제외할 요소 {len(dislikes)}개 확인")
                if improvements:
                    send_stream(f"개선 요청사항 {len(improvements)}개 적용 중...")

            feedback_context = f"""
**이전 피드백 반영 사항:**
- 제외할 요소: {', '.join(feedback_constraints.get('dislikes', []))}
- 개선 요청: {', '.join(feedback_constraints.get('improvements', []))}
- 스타일 방향: {feedback_constraints.get('style_direction', '')}
- 피드백 타입: {feedback_constraints.get('feedback_type', '기타')}

**주의: 위 피드백을 반드시 반영하여 추천해주세요!**
"""
        
        prompt = f"""
        패션 감각이 없어서 자신의 패션 취향을 알고자 하는 타겟층을 위한 TPO 기반 옷 추천을 해주세요.
        
        **TPO 분석 결과:**
        - Time: {tpo_analysis.get('time', '정보없음')}
        - Place: {tpo_analysis.get('place', '정보없음')}  
        - Occasion: {tpo_analysis.get('occasion', '정보없음')}
        
        **결정된 스타일:**
        - 카테고리: {style_category}
        - 특징: {style_features}
        
        **스타일 참고 가이드 (영감만 얻고 완전히 새로운 조합 창조):**
        - 스타일 카테고리: {style_category}
        - 이 스타일의 핵심 특징을 살려 새로운 조합 창조 필요
        - 기존 조합에 얽매이지 말고 TPO에 최적화된 창의적 조합 개발
        
        **날씨/계절 정보:**
        {weather}

        **사용자 정보:**
        {json.dumps(preferences, ensure_ascii=False, indent=2)}

        **체형별 스타일 팁:**
        {body_style_tips}

        **스타일 정보 (데이터베이스 기반):**
        {getattr(self, 'style_knowledge', '스타일 정보 없음')}

        **이전 대화 내용 (MySQL에서 가져온 최근 대화):**
        {conversation_history_context}

        {feedback_context}

        **상황 변경 정보:**
        {'상황이 바뀐 경우 특별히 강조' if situation_changed else '동일 상황 지속 중'}

        **창의적 추천 지침:**
        1. **TPO 최우선**: 현재 상황({current_tpo['time']} + {current_tpo['place']} + {current_tpo['occasion']})에 완벽히 맞는 조합 창조
        2. **고정 템플릿 금지**: "오버사이즈 티셔츠", "크롭 후드티", "그래픽 스웨터" 등 기존 패턴 절대 사용 금지
        3. **상황별 맞춤**:
           - 공부하러 간다면 → 집중에 방해되지 않는 편안하고 심플한 조합
           - 친구들과 만난다면 → 자연스럽고 친근한 느낌의 조합
           - 오후 7시라면 → 저녁 시간대에 적합한 세련된 느낌
        4. **창의적 아이템 조합**: 허용된 카테고리 내에서 새롭고 참신한 조합 개발
        5. **실용성 중심**: 실제로 입고 활동하기 편한 조합 우선
        6. **개성 있는 설명**: 획일적인 표현 대신 상황과 아이템의 특성을 살린 구체적 설명
        7. **소재와 색상의 조화**: 계절과 상황에 맞는 소재, 어울리는 색상 조합
        8. 상의와 하의만 추천 (신발, 아우터 제외)
        9. 피드백이 있다면 반드시 반영하여 개선된 추천 제공
        {'10. 🔄 상황 변경 특별 지침: 완전히 새로운 상황에 최적화된 독창적 추천 제공!' if situation_changed else ''}

        **날씨 반영 가이드:**
        - 현재 온도가 25°C 이상이면 시원한 소재 (린넨, 면) 우선 선택
        - 15°C 이하면 따뜻한 소재 (울, 니트) 고려
        - 비 예보시 빠르게 마르는 소재나 방수 기능 언급
        - 바람이 강하면 바람막이 기능이나 밀착 핏 권장

        **중요: 제목과 설명에서 정확한 카테고리와 색상만 사용하세요.**

        **허용되는 표현만 사용:**
        - "화이트 셔츠", "블랙 셔츠", "블루 셔츠" (shirt)
        - "화이트 티셔츠", "블랙 티셔츠", "그레이 티셔츠" (t-shirt)
        - "블랙 스웨터", "블루 스웨터", "그레이 스웨터" (sweater)
        - "블랙 재킷", "블루 재킷", "그레이 재킷" (jacket)
        - "블랙 팬츠", "블루 팬츠", "그레이 팬츠", "화이트 팬츠" (bottom)

        **사용 가능한 카테고리와 색상:**

        **상의 카테고리 (이 중에서만 선택):**
        - coat (코트)
        - jacket (재킷)
        - jumper (점퍼/후디)
        - cardigan (가디건)
        - blouse (블라우스)
        - t-shirt (티셔츠)
        - sweater (스웨터)
        - vest (조끼)
        - shirt (셔츠)
        - onepiece(dress) (원피스)

        **하의 카테고리:**
        - bottom (모든 하의)

        **색상 (이 중에서만 선택):**
        Black, White, Gray, Red, Orange, Pink, Yellow, Brown, Green, Blue, Purple, Beige, Mixed

        **소재 (이 중에서만 선택):**
        Cotton, Wool, Polyester, Nylon, Silk, Hemp

        🚨🚨🚨 중요: 다른 텍스트 없이 오직 JSON만 응답하세요! 설명이나 마크다운 없이 순수 JSON만! 🚨🚨🚨

        다음 JSON 형식으로 정확히 3가지 추천 코디를 제공하세요:
        {{
            "recommendations": [
                {{
                    "title": "화이트 셔츠와 블랙 팬츠 조합",
                    "description": "화이트 셔츠와 블랙 팬츠로 깔끔하고 세련된 룩을 연출할 수 있어요.",
                    "items": [
                        {{"category": "상의", "item": "shirt", "color": "White", "material": "Cotton"}},
                        {{"category": "하의", "item": "bottom", "color": "Black", "material": "Cotton"}}
                    ],
                    "styling_tips": "화이트 셔츠는 블랙 팬츠와 매치하면 클래식한 느낌을 줄 수 있어요.",
                    "tpo_reason": "깔끔한 조합으로 다양한 상황에 적합해요."
                }},
                {{
                    "title": "블루 스웨터와 그레이 팬츠 조합",
                    "description": "블루 스웨터와 그레이 팬츠로 편안하면서도 스타일리시한 룩을 완성할 수 있어요.",
                    "items": [
                        {{"category": "상의", "item": "sweater", "color": "Blue", "material": "Wool"}},
                        {{"category": "하의", "item": "bottom", "color": "Gray", "material": "Cotton"}}
                    ],
                    "styling_tips": "블루 스웨터는 그레이 팬츠와 조화롭게 어울려 모던한 느낌을 줘요.",
                    "tpo_reason": "편안하면서도 세련된 조합이에요."
                }},
                {{
                    "title": "블랙 재킷과 화이트 팬츠 조합",
                    "description": "블랙 재킷과 화이트 팬츠로 대비가 강한 세련된 스타일을 연출할 수 있어요.",
                    "items": [
                        {{"category": "상의", "item": "jacket", "color": "Black", "material": "Polyester"}},
                        {{"category": "하의", "item": "bottom", "color": "White", "material": "Cotton"}}
                    ],
                    "styling_tips": "블랙 재킷과 화이트 팬츠의 대비로 강렬한 인상을 줄 수 있어요.",
                    "tpo_reason": "모던하고 시크한 조합이에요."
                }}
            ]
        }}
        """

        if send_stream:
            send_stream("AI 모델에게 추천 생성 요청 중...")
            send_stream(f"분석 대상 스타일: {style_category}")
            if style_combinations:
                send_stream(f"참고할 스타일 조합 {len(style_combinations)}개 검토 중...")

        try:
            if send_stream:
                send_stream("GPT-4 모델이 개인 맞춤 추천을 생성하고 있습니다...")

            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                max_tokens=1500,
                timeout=25
            )
            
            if send_stream:
                send_stream("AI 모델 응답 수신 완료!")
                send_stream("추천 데이터 파싱 중...")

            response_text = response.choices[0].message.content.strip()
            # JSON 블록 마크다운 제거
            if response_text.startswith('```json'):
                response_text = response_text[7:-3].strip()
            elif response_text.startswith('```'):
                response_text = response_text[3:-3].strip()

            recommendations_data = json.loads(response_text)
            state["recommendations"] = recommendations_data["recommendations"]

            if send_stream:
                recommendations_count = len(recommendations_data["recommendations"])
                send_stream(f"{recommendations_count}개의 맞춤 추천 생성 완료!")
                for i, rec in enumerate(recommendations_data["recommendations"], 1):
                    send_stream(f"추천 {i}: {rec.get('title', '제목없음')}")
            
        except Exception as e:
            print(f"추천 생성 오류: {e}")
            if send_stream:
                send_stream("AI 모델 응답 처리 중 오류 발생")
                send_stream("기본 추천으로 대체 생성 중...")

            # AI 모델 응답 실패 시 빈 추천 리스트 반환
            state["recommendations"] = []
        
        return state
    
    def _get_body_style_tips(self, body_info):
        """BMI 기반 체형별 스타일 팁 생성"""
        if not body_info:
            return "체형 정보가 없어 일반적인 스타일 팁을 적용합니다."
            
        # None 타입 체크 및 안전한 처리
        bmi_category = body_info.get("bmi_category", "")
        body_type = body_info.get("body_type", "")
        
        # None이나 빈 문자열 처리
        bmi_category = bmi_category.lower() if bmi_category else ""
        body_type = body_type.lower() if body_type else ""
        
        # BMI 기준별 체형 팁
        bmi_tips = {
            "저체중": {
                "general": "얇은 체형에는 레이어링과 볼륨감 있는 스타일이 도움됩니다.",
                "tops": "오버핏이나 루즈한 핏의 상의로 상체 볼륨 연출",
                "bottoms": "와이드 팬츠나 벌키한 실루엣으로 하체 볼륨 추가", 
                "layering": "가디건, 베스트, 자켓 등 레이어링으로 입체감 표현",
                "colors": "밝은 색상이나 패턴으로 시각적 볼륨 효과"
            },
            "정상": {
                "general": "표준 체형으로 대부분의 스타일이 잘 어울립니다.",
                "balance": "상하의 비율을 맞춰 균형 잡힌 실루엣 연출",
                "fit": "슬림핏과 레귤러핏 모두 활용 가능",
                "versatile": "트렌드 아이템도 무리 없이 소화 가능"
            },
            "과체중": {
                "general": "체형 커버와 스타일링으로 자신감 있는 룩 연출이 가능합니다.",
                "tops": "V넥이나 슬림한 핏의 상의로 상체 라인 정리",
                "bottoms": "스트레이트나 부츠컷 팬츠로 하체 라인 보완",
                "colors": "다크 톤 베이스에 포인트 색상 활용",
                "avoid": "너무 타이트하거나 오버사이즈는 피하고 적절한 핏 선택"
            },
            "비만": {
                "general": "편안하고 스타일리시한 핏으로 자연스러운 실루엣을 만들어보세요.",
                "fit": "세미 루즈핏으로 편안함과 스타일 모두 고려",
                "vertical": "세로 라인을 강조하는 스타일링으로 시각적 효과",
                "layering": "적절한 레이어링으로 입체감과 스타일 연출",
                "confidence": "편안한 착용감을 우선으로 자신감 있게 연출"
            }
        }
        
        # 체형별 추가 팁 
        body_type_tips = {
            "마른형": "볼륨감 있는 아이템과 레이어링으로 풍성한 실루엣 연출",
            "보통": "다양한 스타일 시도 가능, 트렌드 아이템도 적극 활용",
            "통통": "핏이 좋은 아이템 선택과 색상 활용으로 스타일리시한 룩 완성"
        }
        
        # 팁 조합
        tips = []
        
        if bmi_category in bmi_tips:
            bmi_tip = bmi_tips[bmi_category]
            tips.append(f"BMI 기준 팁: {bmi_tip['general']}")
            
            # 세부 팁들 추가 
            for key, tip in bmi_tip.items():
                if key != "general" and tip:
                    tips.append(f"- {tip}")
        
        if body_type in body_type_tips:
            tips.append(f"체형별 팁: {body_type_tips[body_type]}")
            
        if not tips:
            tips.append("모든 체형에 어울리는 핏과 스타일로 자신감 있게 연출하세요!")
            
        return " ".join(tips)

    def _detect_situation_change(self, previous_tpo: Dict, current_tpo: Dict) -> bool:
        """상황 변경 감지 - 장소나 상황이 바뀌면 True 반환"""
        if not previous_tpo:  # 이전 TPO 정보가 없으면 변경되지 않음
            return False

        # 의미있는 변경만 감지 (정보없음 → 구체적 정보 또는 구체적 정보 간 변경)
        significant_changes = []

        # 시간 변경 체크
        prev_time = previous_tpo.get('time', '정보없음')
        curr_time = current_tpo.get('time', '정보없음')
        if prev_time != '정보없음' and curr_time != '정보없음' and prev_time != curr_time:
            significant_changes.append('time')

        # 장소 변경 체크 (더 중요함)
        prev_place = previous_tpo.get('place', '정보없음')
        curr_place = current_tpo.get('place', '정보없음')
        if prev_place != '정보없음' and curr_place != '정보없음' and prev_place != curr_place:
            significant_changes.append('place')

        # 상황 변경 체크 (가장 중요함)
        prev_occasion = previous_tpo.get('occasion', '정보없음')
        curr_occasion = current_tpo.get('occasion', '정보없음')
        if prev_occasion != '정보없음' and curr_occasion != '정보없음' and prev_occasion != curr_occasion:
            significant_changes.append('occasion')

        # 장소나 상황이 변경되면 상황 변경으로 간주
        return 'place' in significant_changes or 'occasion' in significant_changes

    def format_response(self, state: AgentState) -> AgentState:
        recommendations = state["recommendations"]
        preferences = state["user_preferences"]
        tpo_analysis = state.get("tpo_analysis", {})
        feedback_constraints = state.get("feedback_constraints", {})

        # 누적된 TPO 정보도 확인 (더 완전한 정보를 위해)
        accumulated_tpo = state.get("accumulated_tpo", {})

        # 최종 TPO 정보 결합 (tpo_analysis 우선, 없으면 accumulated_tpo 사용)
        final_tpo = {
            'time': tpo_analysis.get('time') or accumulated_tpo.get('time', '정보없음'),
            'place': tpo_analysis.get('place') or accumulated_tpo.get('place', '정보없음'),
            'occasion': tpo_analysis.get('occasion') or accumulated_tpo.get('occasion', '정보없음')
        }

        # 간단한 응답 메시지로 변경
        simple_response = "옷을 추천해드리겠습니다."

        # 상황에 따른 간단한 멘트 추가
        if feedback_constraints:
            simple_response = "피드백을 반영해서 새로운 옷을 추천해드리겠습니다."

        # TPO 정보가 모두 없는 경우 기본 메시지
        def format_tpo_value(value):
            if not value or value in ['정보없음', 'N/A', '']:
                return '일반적인 상황'
            return value

        # 추천 정보를 JSON으로 저장 (모달에서 사용) - TPO와 선호도 정보 제거
        detailed_response = """**추천 코디:**

"""

        for i, rec in enumerate(recommendations, 1):
            detailed_response += f"""
**{i}. {rec['title']}**
{rec['description']}

**구성 아이템:**
"""
            for item in rec['items']:
                price_info = item.get('price_range', '가격 미정')
                detailed_response += f"- {item['category']}: {item['item']} ({item['color']}, {item['material']}) - {price_info}\n"

            detailed_response += f"\n**스타일링 팁:** {rec['styling_tips']}\n"

            if rec.get('tpo_reason'):
                detailed_response += f"**TPO 적합성:** {rec['tpo_reason']}\n"

            detailed_response += "\n---\n"

        # 간단한 메시지만 전송하고, 상세 정보는 모달에서 보여줄 수 있도록 숨김
        state["messages"].append(AIMessage(content=detailed_response))
        return state
    
    def run_with_streaming(self, user_input: str, stream_callback=None):
        """스트리밍을 지원하는 추천 실행"""
        def send_stream(message, event_type="debug"):
            if stream_callback:
                stream_callback({"type": event_type, "content": message})

        send_stream("사용자 요청 분석 시작...")

        # 대화 컨텍스트 추가
        conversation_context = self.get_conversation_context()

        # 데이터베이스에서 최신 대화 히스토리 가져오기
        if self.chat_session_id and self.user_info:
            try:
                user_id = self.user_info['user_id']
                recent_history = self.db.get_chat_history(user_id, self.chat_session_id, limit=10)
                send_stream(f"MySQL에서 {len(recent_history)}개 메시지 로드 완료")
            except Exception as e:
                send_stream(f"히스토리 조회 실패: {e}")
                recent_history = []
        else:
            recent_history = []

        # 워크플로우 실행
        send_stream("AI 워크플로우 시작...")

        # 기존 워크플로우 로직과 동일하지만 스트리밍 추가
        # 데이터베이스에서 기존 TPO 정보 로드
        existing_tpo = self.load_tpo_from_db()

        initial_state = {
            "messages": [HumanMessage(content=user_input)],
            "user_info": self.user_info,
            "user_preferences": {},
            "weather_info": "",
            "style_category": "",
            "recommendations": [],
            "recent_history": recent_history,
            "conversation_history": self.conversation_history,
            "history_summary": conversation_context,
            "needs_clarification": False,
            "clarification_questions": [],
            "tpo_analysis": existing_tpo.copy() if existing_tpo else {},
            "accumulated_tpo": existing_tpo.copy() if existing_tpo else {},
            "weather_requirements": {},
            "body_info": {},
            "style_features": "",
            "style_combinations": [],
            "has_feedback": False,
            "feedback_analysis": {},
            "feedback_constraints": {}
        }

        # 스트리밍 콜백을 상태에 추가
        initial_state["stream_callback"] = send_stream

        try:
            send_stream("워크플로우 실행 시작...")
            result = self.workflow.invoke(initial_state)

            send_stream("최종 응답 생성 중...")
            final_response = result.get("messages", [])[-1].content if result.get("messages") else "응답을 생성할 수 없습니다."

            send_stream("추천 생성 완료!")
            return final_response
        except Exception as e:
            error_msg = f"워크플로우 실행 오류: {e}"
            send_stream(f"오류 발생: {error_msg}", "error")
            return error_msg

    def run(self, user_input: str) -> str:
        # 대화 컨텍스트 추가
        conversation_context = self.get_conversation_context()

        # 데이터베이스에서 최신 대화 히스토리 가져오기
        if self.chat_session_id and self.user_info:
            try:
                user_id = self.user_info['user_id']
                recent_history = self.db.get_chat_history(user_id, self.chat_session_id, limit=10)
                print(f"워크플로우에 전달할 히스토리: {len(recent_history)}개 메시지")
            except Exception as e:
                print(f"히스토리 조회 실패: {e}")
                recent_history = []
        else:
            recent_history = []

        # 데이터베이스에서 기존 TPO 정보 로드
        existing_tpo = self.load_tpo_from_db()

        initial_state = {
            "messages": [HumanMessage(content=user_input)],
            "user_info": self.user_info,
            "user_preferences": {},
            "weather_info": "",
            "style_category": "",
            "recommendations": [],
            "recent_history": recent_history,
            "conversation_history": self.conversation_history,
            "history_summary": conversation_context,
            "needs_clarification": False,
            "clarification_questions": [],
            # TPO 관련 필드 초기화 (기존 TPO 정보 로드)
            "tpo_analysis": existing_tpo.copy() if existing_tpo else {},
            "accumulated_tpo": existing_tpo.copy() if existing_tpo else {},  # 누적된 TPO 정보
            "weather_requirements": {},
            "body_info": {},
            "style_features": "",
            "style_combinations": [],
            # 피드백 관련 필드 초기화
            "has_feedback": False,
            "feedback_analysis": {},
            "feedback_constraints": {},
            # 지역 정보 관련 필드 초기화
            "needs_location_clarification": False,
            "vague_location": "",
            # 선택 대기 관련 필드 초기화
            "waiting_for_selection": False,
            "last_recommendations": [],
            "has_selection": False,
            "selected_recommendation": "",
            # 추천 확인 관련 필드 초기화
            "needs_confirmation": False,
            "confirmation_message": "",
            "is_confirmed": False
        }

        result = self.workflow.invoke(initial_state)
        content = result["messages"][-1].content

        # 인코딩 문제를 일으키는 모든 특수 문자 및 이모지 제거
        content = self.clean_text_for_encoding(content)

        # 로컬 히스토리만 업데이트 (DB 저장은 백엔드에서 처리)
        try:
            # 로컬 히스토리 업데이트
            self.conversation_history.append({
                'role': 'user',
                'content': user_input,
                'timestamp': datetime.now().isoformat()
            })
            self.conversation_history.append({
                'role': 'assistant',
                'content': content,
                'timestamp': datetime.now().isoformat()
            })

        except Exception as e:
            print(f"대화 저장 실패: {e}")
            import traceback
            traceback.print_exc()

        return content

def main():
    print("개인 맞춤 옷 추천 AI 에이전트에 오신 것을 환영합니다!")
    print("먼저 사용자 인증을 진행합니다.\n")
    
    # 사용자 이름 입력
    user_name = input("이름을 입력하세요: ").strip()
    
    if not user_name:
        print("이름을 입력해주세요.")
        return
    
    # GMS API 키 설정
    api_key = os.getenv("GMS_API_KEY")
    if not api_key:
        api_key = input("GMS API 키를 입력하세요: ")
    
    # 에이전트 초기화 (사용자 인증 포함)
    try:
        agent = ClothingRecommendationAgent(api_key, user_name)
    except ValueError as e:
        print(str(e))
        print("\n데이터베이스에 등록된 사용자만 이용 가능합니다.")
        return
    
    print(f"\n{user_name}님, 환영합니다!")
    print("TPO(Time, Place, Occasion) 기반 맞춤형 패션 추천 AI입니다!")
    print("패션 감각이 없어서 자신의 패션 취향을 알고자 하는 분들을 위한 서비스")
    print("데이터베이스의 회원 정보와 실시간 날씨까지 고려한 개인화 추천!")
    print("\n주요 기능:")
    print("TPO 우선순위 분석 (시간→장소→상황)")
    print("날씨 & 이동 경로 고려")
    print("각 스타일별 5-8개 대중적 조합 참고")
    print("BMI 기반 체형별 맞춤 스타일 팁")
    print("피드백 기반 추천 개선")
    print("\n사용 예시:")
    print("- TPO 명확: '오늘 저녁 강남역에서 데이트'")
    print("- 피드백: '색깔이 너무 어둡고, 셔츠 말고 다른걸로'")
    print("- 체형 고려: '키 175cm, 마른 체형입니다'")
    print("\n종료: 'quit', 'exit', '종료' 입력")
    print("히스토리 확인: 'history' 입력")
    print("히스토리 초기화: 'clear' 입력")
    print("\n" + "="*60 + "\n")
    
    while True:
        user_input = input("사용자: ")
        
        if user_input.lower() in ['quit', 'exit', '종료']:
            print("이용해주셔서 감사합니다!")
            break
        
        if user_input.lower() == 'history':
            print(f"\n**대화 히스토리** ({len(agent.conversation_history)}개)")
            if not agent.conversation_history:
                print("아직 대화 기록이 없습니다.")
            else:
                for i, conv in enumerate(agent.conversation_history, 1):
                    print(f"{i}. {conv.get('message_content', conv.get('user_input', ''))}")
            print("\n" + "="*50 + "\n")
            continue
        
        if user_input.lower() == 'clear':
            agent.conversation_history = []
            print("대화 히스토리가 초기화되었습니다.\n")
            continue
        
        if not user_input.strip():
            continue
        
        try:
            print("\nAI 에이전트 분석 중...")
            response = agent.run(user_input)
            print("\n" + response)
            
            # 히스토리 상태 표시
            history_count = len(agent.conversation_history)
            if history_count > 0:
                print(f"\n대화 기록: {history_count}개 저장됨")
            
            print("\n" + "="*60 + "\n")
            
        except Exception as e:
            print(f"오류가 발생했습니다: {e}")
            print("다시 시도해주세요.\n")

if __name__ == "__main__":
    main()