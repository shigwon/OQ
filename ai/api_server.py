"""
의류 추천 AI 에이전트 REST API 서버
FastAPI를 사용한 프론트엔드 통신 인터페이스
"""

import os
import sys
import locale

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

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any, AsyncGenerator, Union
import os
import json
import asyncio
from dotenv import load_dotenv

from clothing_recommendation_agent import ClothingRecommendationAgent
from database_manager import DatabaseManager
import re

def clean_text_for_encoding(text: str) -> str:
    """cp949 인코딩 에러를 방지하기 위해 텍스트를 완전히 정제"""
    if not isinstance(text, str):
        return str(text)

    # 1단계: 모든 이모지와 특수 유니코드 문자 제거
    # 이모지 범위: 1F600-1F64F, 1F300-1F5FF, 1F680-1F6FF, 1F1E0-1F1FF, 2600-26FF, 2700-27BF
    text = re.sub(r'[\U0001F600-\U0001F64F\U0001F300-\U0001F5FF\U0001F680-\U0001F6FF\U0001F1E0-\U0001F1FF\u2600-\u26FF\u2700-\u27BF\u2B00-\u2BFF\u3000-\u303F]', '', text)

    # 2단계: 특정 문제 문자들 직접 제거 (경고 기호 등)
    problem_chars = ['⚠', '️', '❗', '❌', '✅', '⭐', '✨', '🌟', '💡', '🔥', '💎', '🎯']
    for char in problem_chars:
        text = text.replace(char, '')

    # 3단계: 한글, 영문, 숫자, 기본 특수문자만 유지 (더 엄격하게)
    text = re.sub(r'[^\w\s가-힣ㄱ-ㅎㅏ-ㅣ!@#$%^&*()_+=\[\]:";\'<>?,./\\-]', '', text)

    # 4단계: cp949 인코딩 테스트 및 문제 문자 제거
    try:
        text.encode('cp949')
        return text.strip()
    except UnicodeEncodeError:
        # 문제가 되는 문자들을 하나씩 찾아서 제거
        clean_chars = []
        for char in text:
            try:
                char.encode('cp949')
                clean_chars.append(char)
            except UnicodeEncodeError:
                # 문제 문자는 공백으로 대체
                clean_chars.append(' ')

        result = ''.join(clean_chars)
        # 연속된 공백 정리
        result = re.sub(r'\s+', ' ', result)
        return result.strip()

# 환경 변수 로드
load_dotenv()

# FastAPI 앱 생성
app = FastAPI(
    title="의류 추천 AI API",
    description="TPO 기반 개인 맞춤형 패션 추천 서비스",
    version="1.0.0"
)

# CORS 설정 (프론트엔드 통신 허용)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*"
    ],  # 프론트엔드 개발 서버 포트들
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 글로벌 변수로 에이전트 인스턴스 관리
agent_instances: Dict[str, ClothingRecommendationAgent] = {}

# 요청/응답 모델 정의
class RecommendationRequest(BaseModel):
    user_name: str = Field(..., description="사용자 이름")
    message: str = Field(..., description="사용자 메시지")
    chat_session_id: Optional[int] = Field(None, description="채팅 세션 ID")

class RecommendationRequestWithUserId(BaseModel):
    userId: int = Field(..., description="사용자 ID")
    message: str = Field(..., description="사용자 메시지")
    sessionId: Optional[int] = Field(None, description="세션 ID")

class UserLoginRequest(BaseModel):
    user_name: str = Field(..., description="사용자 이름")

class ClothingItem(BaseModel):
    category: str
    item: str
    color: str
    material: str
    brand_suggestion: Optional[str] = None
    price_range: str

class Recommendation(BaseModel):
    title: str
    description: str
    items: List[ClothingItem]
    styling_tips: str
    tpo_reason: Optional[str] = None

class TPOAnalysis(BaseModel):
    time: str
    place: str
    occasion: str

class UserPreferences(BaseModel):
    style: str
    budget: str
    colors: List[str]

class RecommendationResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None
    
class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    detail: Optional[str] = None

# 에이전트 의존성 함수
def get_agent(user_name: str, chat_session_id: int = None) -> ClothingRecommendationAgent:
    """사용자별 에이전트 인스턴스 가져오기"""
    # 세션별로 고유한 키 생성
    agent_key = f"{user_name}_{chat_session_id}" if chat_session_id else user_name

    if agent_key not in agent_instances:
        try:
            api_key = os.getenv("GMS_API_KEY")
            if not api_key:
                raise HTTPException(status_code=500, detail="GMS API 키가 설정되지 않았습니다")

            agent = ClothingRecommendationAgent(api_key, user_name, chat_session_id)
            agent_instances[agent_key] = agent

        except ValueError as e:
            raise HTTPException(status_code=404, detail=f"사용자를 찾을 수 없습니다: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"에이전트 생성 실패: {str(e)}")

    return agent_instances[agent_key]

# API 엔드포인트들

@app.get("/", response_model=Dict[str, str])
async def root():
    """API 상태 확인"""
    return {
        "message": "의류 추천 AI API 서버",
        "status": "running",
        "version": "1.0.0"
    }

@app.post("/ai/auth/login", response_model=RecommendationResponse)
async def login_user(request: UserLoginRequest):
    """사용자 로그인 및 에이전트 초기화"""
    try:
        # 에이전트 생성 시도 (사용자 인증 포함)
        agent = get_agent(request.user_name)
        
        return RecommendationResponse(
            success=True,
            message=f"{request.user_name}님 로그인 성공",
            data={
                "user_name": request.user_name,
                "user_info": agent.user_info
            }
        )
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def get_user_name_by_id(user_id: int) -> str:
    """사용자 ID로 사용자 이름 조회"""
    db = DatabaseManager()
    try:
        if db.connect():
            # 사용자 ID로 이름 조회
            query = "SELECT name FROM users WHERE user_id = %s"
            result = db.execute_query(query, (user_id,))
            if result and len(result) > 0:
                return result[0]['name']
            else:
                raise HTTPException(status_code=404, detail=f"사용자를 찾을 수 없습니다: user_id={user_id}")
        else:
            raise HTTPException(status_code=500, detail="데이터베이스 연결 실패")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"사용자 조회 실패: {str(e)}")
    finally:
        db.disconnect()

@app.post("/ai/request/debug-stream")
async def ai_request_debug_stream(request: dict):
    """AI 분석 과정 디버그 로그 스트리밍"""
    async def generate_debug_stream():
        try:
            # 요청에서 필드 추출
            if "userId" in request:
                user_name = get_user_name_by_id(request["userId"])
                chat_session_id = request.get("sessionId")
                message = request["message"]
            else:
                user_name = request["user_name"]
                chat_session_id = request.get("chat_session_id")
                message = request["message"]

            # 사용자 에이전트 가져오기
            agent = get_agent(user_name, chat_session_id)

            # 스트리밍 콜백 정의
            def stream_callback(data):
                return data

            # 스트리밍 메시지 수집용 리스트
            debug_messages = []

            def capture_debug(data):
                debug_messages.append(data['content'])

            # 추천 실행 (디버그 메시지만 수집)
            agent.run_with_streaming(message, capture_debug)

            # 디버그 메시지들을 하나씩 스트리밍
            for debug_msg in debug_messages:
                yield f"data: {json.dumps({'content': debug_msg}, ensure_ascii=False)}\n\n"
                # 약간의 딜레이로 실시간 느낌 연출
                await asyncio.sleep(0.3)

            # 완료 신호
            yield f"data: {json.dumps({'content': '분석 완료'}, ensure_ascii=False)}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'content': f'오류: {str(e)}'}, ensure_ascii=False)}\n\n"

    return StreamingResponse(generate_debug_stream(), media_type="text/event-stream")

@app.post("/ai/request")
async def ai_request(request: dict):
    """Spring Boot에서 전달받은 AI 요청 처리 (JSON 응답)"""
    try:
        # 요청에서 필드 추출
        if "userId" in request:
            user_name = get_user_name_by_id(request["userId"])
            chat_session_id = request.get("sessionId")
            message = request["message"]
        else:
            user_name = request["user_name"]
            chat_session_id = request.get("chat_session_id")
            message = request["message"]

        # 사용자 에이전트 가져오기
        agent = get_agent(user_name, chat_session_id)

        # 추천 실행
        response = agent.run(message)

        # 응답 정제
        cleaned_response = clean_text_for_encoding(response)

        # AI 에이전트의 추천 데이터 가져오기
        agent_state = getattr(agent, 'state', {})
        recommendations_json = agent_state.get('recommendations', [])

        parsed_response = parse_agent_response(cleaned_response, recommendations_json)
        # flag는 parse_agent_response에서 올바르게 설정되므로 덮어쓰지 않음
        parsed_response["message"] = message

        # JSON 응답 반환
        return {
            'success': True,
            'message': '추천 완료',
            'data': parsed_response
        }

    except Exception as e:
        error_detail = str(e)
        return {
            'success': False,
            'error': '추천 생성 실패',
            'detail': error_detail
        }

@app.post("/ai/recommendation", response_model=RecommendationResponse)
async def get_recommendation(request: RecommendationRequest):
    """의류 추천 요청 (기존 호환성용)"""
    try:
        # 사용자 에이전트 가져오기
        agent = get_agent(request.user_name)

        # 추천 실행
        response = agent.run(request.message)

        # 응답 파싱 및 구조화
        parsed_response = parse_agent_response(response)

        # 실제 메시지 포함
        parsed_response["message"] = request.message

        return RecommendationResponse(
            success=True,
            message="추천 완료",
            data=parsed_response
        )

    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"추천 생성 실패: {str(e)}")

@app.post("/ai/recommendation/stream")
async def get_recommendation_stream(request: RecommendationRequest):
    """의류 추천 스트리밍 요청"""
    async def generate_stream() -> AsyncGenerator[str, None]:
        try:
            # 사용자 에이전트 가져오기
            agent = get_agent(request.user_name)

            # 추천 실행 (실제 API에서는 스트리밍을 지원해야 함)
            response = agent.run(request.message)

            # 응답 포맷팅 - 줄바꿈 추가
            formatted_response = format_ai_response(response)

            # 줄바꿈을 유지하면서 스트리밍하기 위해 줄 단위로 분할
            lines = formatted_response.split('\n')

            for line_idx, line in enumerate(lines):
                if line.strip():  # 빈 줄이 아닌 경우
                    words = line.split()
                    current_chunk = ""

                    for i, word in enumerate(words):
                        current_chunk += word + " "

                        # 5-7단어마다 또는 문장 부호에서 청크 전송 (속도 향상)
                        if (i + 1) % 6 == 0 or word.endswith(('.', '!', '?', ',', ':')):
                            # SSE 형식으로 데이터 전송
                            yield f"data: {json.dumps({'content': current_chunk, 'done': False}, ensure_ascii=False)}\n\n"
                            current_chunk = ""
                            # 지연 시간 단축
                            await asyncio.sleep(0.03)

                    # 남은 청크 전송
                    if current_chunk:
                        yield f"data: {json.dumps({'content': current_chunk, 'done': False}, ensure_ascii=False)}\n\n"
                        await asyncio.sleep(0.03)

                # 줄바꿈 전송 (마지막 줄이 아닌 경우)
                if line_idx < len(lines) - 1:
                    newline_char = '\n'
                    yield f"data: {json.dumps({'content': newline_char, 'done': False}, ensure_ascii=False)}\n\n"
                    await asyncio.sleep(0.01)

            # 완료 신호 전송
            yield f"data: {json.dumps({'content': '', 'done': True}, ensure_ascii=False)}\n\n"

        except HTTPException as e:
            yield f"data: {json.dumps({'error': e.detail, 'done': True}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e), 'done': True}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

@app.get("/ai/user/{user_name}/history", response_model=RecommendationResponse)
async def get_user_history(user_name: str):
    """사용자 대화 히스토리 조회"""
    try:
        agent = get_agent(user_name)
        
        return RecommendationResponse(
            success=True,
            message="히스토리 조회 완료",
            data={
                "history": agent.conversation_history,
                "count": len(agent.conversation_history)
            }
        )
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/ai/user/{user_name}/history", response_model=RecommendationResponse)
async def clear_user_history(user_name: str):
    """사용자 대화 히스토리 초기화"""
    try:
        agent = get_agent(user_name)
        agent.conversation_history = []
        
        return RecommendationResponse(
            success=True,
            message="히스토리 초기화 완료",
            data={"cleared": True}
        )
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/user/{user_name}/feedback", response_model=RecommendationResponse)
async def submit_feedback(user_name: str, request: RecommendationRequest):
    """피드백 제출 (재추천을 위한)"""
    try:
        agent = get_agent(user_name)
        
        # 피드백을 포함한 메시지로 재추천 실행
        response = agent.run(request.message)
        parsed_response = parse_agent_response(response)
        
        return RecommendationResponse(
            success=True,
            message="피드백 반영 완료",
            data=parsed_response
        )
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/user/{user_name}/selection", response_model=RecommendationResponse)
async def submit_selection(user_name: str, selection_data: Dict[str, Any]):
    """사용자 선택 제출"""
    try:
        agent = get_agent(user_name)
        
        # 선택 메시지 생성
        selection_number = selection_data.get("selection", 1)
        selection_message = f"{selection_number}번 선택!"
        
        # 선택 처리
        response = agent.run(selection_message)
        parsed_response = parse_agent_response(response)
        
        return RecommendationResponse(
            success=True,
            message="선택 완료",
            data=parsed_response
        )
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ai/health", response_model=Dict[str, str])
async def health_check():
    """헬스 체크"""
    return {
        "status": "healthy",
        "database": "connected" if check_database_connection() else "disconnected",
        "api_key": "configured" if os.getenv("GMS_API_KEY") else "missing"
    }

# 헬퍼 함수들

def parse_agent_response(response: str, recommendations_json: List[Dict] = None) -> Dict[str, Any]:
    """에이전트 응답을 구조화된 데이터로 파싱 (JSON 추천 데이터 포함)"""

    # 응답 포맷팅 - 줄바꿈 추가
    formatted_response = format_ai_response(response)

    # flag 판단: 최종 옷 추천인지 추가 질문인지 구분
    flag = determine_response_flag(response)

    # 기본 응답 구조
    parsed = {
        "raw_response": response,
        "type": "text",
        "recommendations": [],
        "tpo_analysis": None,
        "user_preferences": None,
        "requires_selection": False,
        "requires_clarification": False,
        "flag": flag,  # 0: 추가 질문 필요, 1: 최종 추천 완료
        "outfits": []  # 3개의 추천 아이템 세트
    }

    # 패션 관련 질문인지 컨텍스트를 고려해서 판단
    is_irrelevant_response = determine_irrelevant_response(response)

    if is_irrelevant_response:
        # 완전히 관련없는 질문에 대한 응답이면 outfits 비워두기
        parsed["outfits"] = []
        print("관련없는 질문 - outfits 생성 안함")
    else:
        # JSON 추천 데이터가 있으면 사용, 없으면 텍스트 파싱
        if recommendations_json and len(recommendations_json) > 0:
            print(f"JSON 추천 데이터 사용: {len(recommendations_json)}개 세트")
            outfits_data = extract_outfit_recommendations_from_json(recommendations_json)
            parsed["outfits"] = {"outfits": outfits_data}
            print(f"JSON에서 파싱된 outfits 수: {len(outfits_data)}")
        else:
            print("텍스트 파싱 방식 사용 (fallback)")
            outfits_data = extract_outfit_recommendations(response)
            parsed["outfits"] = {"outfits": outfits_data}
            print(f"텍스트에서 파싱된 outfits 수: {len(outfits_data)}")

    # 포맷팅된 응답 반환
    parsed["type"] = "raw_text"
    parsed["full_response"] = formatted_response

    return parsed

def determine_irrelevant_response(response: str) -> bool:
    """응답이 완전히 관련없는 질문에 대한 거부 응답인지 판단"""

    # 명확한 거부 응답 패턴들
    rejection_patterns = [
        "저희 매장에서 도와드릴 수 없어요",
        "저희는 패션 전문점이라서요",
        "패션 전문점이라서",
        "그런 건 저희 매장에서",
        "옷 관련해서만 도와드릴",
        "의류 추천만 가능합니다"
    ]

    # 완전한 거부 응답의 전형적인 구조 패턴들
    full_rejection_indicators = [
        "어머, 손님!",
        "그런 건 저희 매장에서 도와드릴 수 없어요",
        "이런 걸로 도와드릴 수 있답니다:",
        "옷 관련해서 뭐든지 편하게"
    ]

    # 패션 상담 중간의 자연스러운 정보 교환 패턴들 (허용해야 함)
    natural_info_patterns = [
        "레스토랑",
        "이탈리안",
        "카페",
        "실내", "실외",
        "오전", "오후", "저녁", "밤",
        "회사", "학교", "집",
        "친구", "연인", "가족",
        "공식", "비공식",
        "따뜻한", "시원한", "추운",
        "예산", "가격",
        "브랜드",
        "색상", "컬러"
    ]

    # 짧은 응답들 (자연스러운 대답들) - 허용
    if len(response.strip()) < 20:
        has_rejection = any(pattern in response for pattern in rejection_patterns)
        return has_rejection

    # 완전한 거부 응답 구조인지 확인
    full_rejection_count = sum(1 for pattern in full_rejection_indicators if pattern in response)

    if full_rejection_count >= 2:
        # 전형적인 거부 응답 구조가 2개 이상 포함되면 거부 응답으로 판단
        print(f"완전한 거부 응답 구조 감지 (패턴 {full_rejection_count}개)")
        return True

    # 명확한 거부 응답이 있는지 확인
    has_clear_rejection = any(pattern in response for pattern in rejection_patterns)

    if not has_clear_rejection:
        # 거부 키워드가 없으면 관련 질문으로 간주
        return False

    # 거부 키워드가 있지만 자연스러운 정보 교환인지 확인
    has_natural_info = any(pattern in response for pattern in natural_info_patterns)

    # 자연스러운 정보가 있고, 완전한 거부 구조가 아니면 허용
    if has_natural_info and full_rejection_count < 2:
        print(f"거부 키워드 있지만 자연스러운 정보 교환으로 허용")
        return False

    # 단순한 거부 키워드만 있는 경우 거부로 판단
    print(f"단순 거부 응답으로 판단")
    return True

def determine_response_flag(response: str) -> int:
    """응답 내용을 분석해서 flag 결정"""

    # 최종 추천을 나타내는 키워드들
    final_recommendation_keywords = [
        "추천 코디",
        "TPO 기반 맞춤 추천",
        "구성 아이템",
        "스타일링 팁",
        "피드백 반영 맞춤 추천",
        "옷을 추천해드리겠습니다",
        "추천해드리겠습니다",
        "코디를 제안",
        "의상을 추천",
        "**1.",
        "**2.",
        "**3.",
        "1. ",
        "2. ",
        "3. ",
        "상의:",
        "하의:",
        "• 상의",
        "• 하의"
    ]

    # 추가 질문을 나타내는 키워드들
    question_keywords = [
        "패션 취향 분석을 위해",
        "TPO 정보가 필요해요",
        "답변해주세요",
        "어떤",
        "언제",
        "어디서",
        "누구와",
        "어떻게",
        "궁금",
        "알려주세요",
        "말씀해주세요",
        "선택해주세요",
        "필요해요",
        "원하시나요",
        "계신가요"
    ]

    import re

    # 3가지 옷 추천 목록이 있으면 최종 추천으로 판단 (flag = 1)
    numbered_items = re.findall(r'\*?\*?\d+\.\s*[가-힣a-zA-Z]', response)
    if len(numbered_items) >= 2:  # 2개 이상의 번호 매겨진 항목이 있으면 추천으로 판단
        return 1

    # 상의/하의 구성이 있으면 최종 추천으로 판단
    if ("상의:" in response or "하의:" in response or
        "• 상의" in response or "• 하의" in response):
        return 1

    # 구성 아이템이나 옷 종류가 언급되면 최종 추천으로 판단
    clothing_items = ["티셔츠", "셔츠", "바지", "청바지", "면바지", "후디", "맨투맨", "스웻팬츠", "원피스", "스커트"]
    clothing_count = sum(1 for item in clothing_items if item in response)
    if clothing_count >= 2:  # 2개 이상의 의류 아이템이 언급되면 추천으로 판단
        return 1

    # 최종 추천 키워드가 포함되어 있으면 flag = 1
    for keyword in final_recommendation_keywords:
        if keyword in response:
            return 1

    # 질문 키워드가 포함되어 있으면 flag = 0
    for keyword in question_keywords:
        if keyword in response:
            return 0

    # 기본값은 추가 질문으로 간주
    return 0

def format_ai_response(response: str) -> str:
    """AI 응답에 줄바꿈 추가하여 포맷팅"""
    import re

    print(f"Original response: {response[:100]}...")  # 디버깅용

    # TPO 분석 결과와 사용자 선호도 섹션 제거
    response = re.sub(r'\*\*TPO 분석 결과:\*\*.*?(?=\*\*추천 코디:\*\*|\*\*\d+\.)', '', response, flags=re.DOTALL)
    response = re.sub(r'\*\*사용자 선호도:\*\*.*?(?=\*\*추천 코디:\*\*|\*\*\d+\.)', '', response, flags=re.DOTALL)

    # 가격 관련 정보 제거
    response = re.sub(r'\s*-\s*가격[^-\n]*', '', response)
    response = re.sub(r'가격\s*미정', '', response)

    # TPO 응답의 특수한 패턴을 처리
    # "필요해요! 1." -> "필요해요!\n1."로 변경
    response = re.sub(r'(필요해요!)\s*(\d+\.)', r'\1\n\2', response)

    # "계신가요? 2." -> "계신가요?\n2."로 변경
    response = re.sub(r'(계신가요\?)\s*(\d+\.)', r'\1\n\2', response)

    # "계신가요? TPO" -> "계신가요?\nTPO"로 변경
    response = re.sub(r'(계신가요\?)\s*(TPO)', r'\1\n\2', response)

    # 일반적인 패턴들
    # 숫자. 패턴 앞에 줄바꿈 추가
    response = re.sub(r'(\d+\.\s)', r'\n\1', response)

    # TPO 기반으로... 앞에 줄바꿈 추가
    response = re.sub(r'(TPO\s?기반으로)', r'\n\1', response)

    # **제목** 패턴은 프론트엔드에서 처리하므로 백엔드에서는 줄바꿈만 추가
    # 단순하게 **로 시작하는 줄 앞에 줄바꿈 추가
    response = re.sub(r'(\*\*)', r'\n\1', response)

    # 중복 줄바꿈 방지를 위해 이미 줄바꿈이 있는 경우 제외
    response = re.sub(r'\n\n\*\*', r'\n**', response)

    # • 불릿 포인트 앞에 줄바꿈 추가
    response = re.sub(r'(•\s)', r'\n\1', response)

    # 패션 추천이 아닌 관련없는 질문일 때만 --- 이후 제거
    # 패션 추천에는 "추천 코디", "구성 아이템" 등이 포함됨
    if not ("추천 코디" in response or "구성 아이템" in response or "스타일링 팁" in response):
        # 패션과 관련없는 응답일 때만 첫 번째 --- 이후 제거
        response = re.sub(r'\n?---.*$', '', response, flags=re.DOTALL)
    else:
        # 패션 추천일 때는 --- 구분선 앞뒤에 줄바꿈만 추가
        response = re.sub(r'(---)', r'\n\1\n', response)

    # 연속된 줄바꿈 정리 (2개 이상을 1개로)
    response = re.sub(r'\n{2,}', '\n', response)

    # 맨 앞뒤 공백과 줄바꿈 제거
    response = response.strip()

    # ** 처리는 프론트엔드에서 하므로 백엔드에서는 제거하지 않음

    # 다시 한번 앞뒤 공백 제거
    response = response.strip()

    print(f"Formatted response: {response[:100]}...")  # 디버깅용

    return response

def extract_outfit_recommendations_from_json(recommendations_json: List[Dict]) -> List[Dict[str, Any]]:
    """AI의 JSON 추천 데이터에서 하둡 요청용 outfit 데이터 변환"""
    outfits = []

    try:
        print(f"JSON 추천 데이터 처리 시작: {len(recommendations_json)}개 세트")

        for i, recommendation in enumerate(recommendations_json[:3]):  # 최대 3개
            items = recommendation.get("items", [])

            # 상의와 하의 찾기
            top_item = None
            bottom_item = None

            for item in items:
                if item.get("category") == "상의":
                    top_item = item
                elif item.get("category") == "하의":
                    bottom_item = item

            # 상의 정보 직접 매핑 (파싱 함수 대신 직접 처리)
            top_info = {"category_name": "t-shirt", "color": "White", "material": "Cotton"}
            if top_item:
                # AI가 보낸 item 값을 직접 데이터셋 카테고리로 매핑
                item_name = top_item.get('item', '').lower()
                color = top_item.get('color', 'White')
                material = top_item.get('material', 'Cotton')

                # 직접 카테고리 매핑
                category_mapping = {
                    "shirt": "shirt",
                    "sweater": "sweater",
                    "jacket": "jacket",
                    "coat": "coat",
                    "t-shirt": "t-shirt",
                    "blouse": "blouse",
                    "cardigan": "cardigan",
                    "vest": "vest",
                    "jumper": "jumper",
                    "니트": "sweater",
                    "셔츠": "shirt",
                    "재킷": "jacket",
                    "코트": "coat",
                    "티셔츠": "t-shirt",
                    "블라우스": "blouse",
                    "가디건": "cardigan",
                    "조끼": "vest",
                    "점퍼": "jumper",
                    "후드": "jumper",
                    "후디": "jumper"
                }

                top_category = category_mapping.get(item_name, "t-shirt")
                top_info = {"category_name": top_category, "color": color, "material": material}
                print(f"상의 직접 매핑: {item_name} -> {top_category} ({color}, {material})")

            # 하의 정보 직접 매핑
            bottom_info = {"category_name": "bottom", "color": "Black", "material": "Cotton"}
            if bottom_item:
                color = bottom_item.get('color', 'Black')
                material = bottom_item.get('material', 'Cotton')
                bottom_info = {"category_name": "bottom", "color": color, "material": material}
                print(f"하의 직접 매핑: bottom ({color}, {material})")

            # 하둡 요청 형식으로 변환
            outfit = {
                "set-index": i + 1,
                "top": {
                    "category_name": top_info["category_name"],
                    "color": top_info["color"],
                    "material": top_info["material"]
                },
                "bottom": {
                    "category_name": bottom_info["category_name"],
                    "color": bottom_info["color"],
                    "material": bottom_info["material"]
                }
            }

            outfits.append(outfit)
            print(f"세트 {i+1} 변환 완료: {outfit}")

        # 3개가 안 되면 기본값으로 채우기
        while len(outfits) < 3:
            set_index = len(outfits) + 1
            outfits.append({
                "set-index": set_index,
                "top": {
                    "category_name": "t-shirt",
                    "color": "White",
                    "material": "Cotton"
                },
                "bottom": {
                    "category_name": "bottom",
                    "color": "Black",
                    "material": "Cotton"
                }
            })

    except Exception as e:
        print(f"JSON 추천 처리 중 오류: {e}")
        # 기본 3개 세트 반환
        outfits = []
        for i in range(3):
            outfits.append({
                "set-index": i + 1,
                "top": {
                    "category_name": "t-shirt",
                    "color": "White",
                    "material": "Cotton"
                },
                "bottom": {
                    "category_name": "bottom",
                    "color": "Black",
                    "material": "Cotton"
                }
            })

    return outfits

def extract_outfit_recommendations(response: str) -> List[Dict[str, Any]]:
    """AI 텍스트 응답에서 추천 내용을 파싱하여 outfit 데이터 생성"""
    outfits = []

    try:
        print(f"텍스트 파싱 시작: {response[:200]}...")

        # AI 응답에서 추천 코디 섹션들을 추출
        # 패턴: "1. 제목", "2. 제목", "3. 제목" 형태
        import re

        # 추천 섹션들을 분리
        sections = re.split(r'\*?\*?(\d+)\.\s*([^\n]+)', response)

        # 각 섹션에서 의류 정보 추출
        recommendations = []
        current_section = ""

        for i in range(1, len(sections), 3):  # 숫자, 제목, 내용 순으로 처리
            if i + 2 < len(sections):
                section_num = sections[i]
                section_title = sections[i + 1]
                section_content = sections[i + 2]

                # 이 섹션에서 의류 아이템 추출
                top_item = extract_clothing_from_text(section_content, "상의")
                bottom_item = extract_clothing_from_text(section_content, "하의")

                recommendations.append({
                    "title": section_title,
                    "top": top_item,
                    "bottom": bottom_item
                })

                print(f"섹션 {section_num} 파싱: {section_title}")
                print(f"상의: {top_item}")
                print(f"하의: {bottom_item}")

        # 추천이 없으면 기본 다양한 추천 생성
        if not recommendations:
            print("텍스트에서 추천을 찾을 수 없어 기본 다양한 추천 생성")
            recommendations = [
                {"title": "캐주얼 룩", "top": {"category_name": "t-shirt", "color": "White", "material": "Cotton"}, "bottom": {"category_name": "bottom", "color": "Blue", "material": "Cotton"}},
                {"title": "세미 포멀", "top": {"category_name": "shirt", "color": "Blue", "material": "Cotton"}, "bottom": {"category_name": "bottom", "color": "Black", "material": "Cotton"}},
                {"title": "모던 룩", "top": {"category_name": "sweater", "color": "Gray", "material": "Wool"}, "bottom": {"category_name": "bottom", "color": "Beige", "material": "Cotton"}}
            ]

        # outfit 형식으로 변환
        for i, rec in enumerate(recommendations[:3]):  # 최대 3개
            outfit = {
                "set-index": i + 1,
                "top": rec["top"],
                "bottom": rec["bottom"]
            }
            outfits.append(outfit)
            print(f"생성된 outfit {i+1}: {outfit}")

    except Exception as e:
        print(f"텍스트 파싱 중 오류: {e}")
        # 오류 시 기본 다양한 추천
        outfits = [
            {"set-index": 1, "top": {"category_name": "t-shirt", "color": "White", "material": "Cotton"}, "bottom": {"category_name": "bottom", "color": "Blue", "material": "Cotton"}},
            {"set-index": 2, "top": {"category_name": "shirt", "color": "Blue", "material": "Cotton"}, "bottom": {"category_name": "bottom", "color": "Black", "material": "Cotton"}},
            {"set-index": 3, "top": {"category_name": "sweater", "color": "Gray", "material": "Wool"}, "bottom": {"category_name": "bottom", "color": "Beige", "material": "Cotton"}}
        ]

    return outfits

def extract_clothing_from_text(text: str, clothing_type: str) -> Dict[str, str]:
    """텍스트에서 특정 의류 타입의 정보를 추출"""
    # 기본값
    if clothing_type == "상의":
        default = {"category_name": "t-shirt", "color": "White", "material": "Cotton"}
    else:
        default = {"category_name": "bottom", "color": "Black", "material": "Cotton"}

    try:
        import re

        # 상의/하의 패턴 찾기
        if clothing_type == "상의":
            # "상의: XXX" 또는 "- 상의: XXX" 패턴
            pattern = r'[•\-*]?\s*상의[:\s]*([^\n,]+)'
        else:
            # "하의: XXX" 또는 "- 하의: XXX" 패턴
            pattern = r'[•\-*]?\s*하의[:\s]*([^\n,]+)'

        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            item_text = match.group(1).strip()
            print(f"{clothing_type} 텍스트 추출: {item_text}")

            # 파싱해서 카테고리, 색상, 소재 추출
            parsed = parse_clothing_item_simple(item_text, clothing_type)
            return parsed

        return default

    except Exception as e:
        print(f"{clothing_type} 파싱 오류: {e}")
        return default

def parse_clothing_item_simple(item_text: str, clothing_type: str) -> Dict[str, str]:
    """간단한 의류 아이템 파싱"""
    # 기본값
    if clothing_type == "상의":
        result = {"category_name": "t-shirt", "color": "White", "material": "Cotton"}
    else:
        result = {"category_name": "bottom", "color": "Black", "material": "Cotton"}

    item_lower = item_text.lower()

    # 카테고리 매핑 (상의) - 더 정확한 키워드 매칭
    if clothing_type == "상의":
        if any(word in item_lower for word in ["점퍼", "jumper", "후드", "hood", "크롭 후드", "후드티"]):
            result["category_name"] = "jumper"
        elif any(word in item_lower for word in ["스웨터", "니트", "sweater", "그래픽 스웨터"]):
            result["category_name"] = "sweater"
        elif any(word in item_lower for word in ["재킷", "jacket"]):
            result["category_name"] = "jacket"
        elif any(word in item_lower for word in ["셔츠", "shirt"]):
            result["category_name"] = "shirt"
        elif any(word in item_lower for word in ["티셔츠", "t-shirt", "오버사이즈 티셔츠"]):
            result["category_name"] = "t-shirt"
        elif any(word in item_lower for word in ["코트", "coat"]):
            result["category_name"] = "coat"

    # 색상 추출 - 더 많은 색상 키워드
    color_mapping = {
        "흰": "White", "화이트": "White", "white": "White", "하얀": "White",
        "검은": "Black", "블랙": "Black", "black": "Black", "까만": "Black",
        "파란": "Blue", "블루": "Blue", "blue": "Blue", "네이비": "Blue", "진": "Blue",
        "빨간": "Red", "레드": "Red", "red": "Red",
        "회색": "Gray", "그레이": "Gray", "gray": "Gray",
        "베이지": "Beige", "beige": "Beige",
        "와이드": "Blue",  # 와이드 진 = 블루
        "하이웨스트": "Black",  # 하이웨스트 = 블랙
        "레더": "Black"  # 레더 팬츠 = 블랙
    }

    for korean, english in color_mapping.items():
        if korean in item_lower:
            result["color"] = english
            break

    # 소재 추출
    material_mapping = {
        "면": "Cotton", "코튼": "Cotton", "cotton": "Cotton",
        "울": "Wool", "wool": "Wool",
        "폴리에스터": "Polyester", "polyester": "Polyester"
    }

    for korean, english in material_mapping.items():
        if korean in item_lower:
            result["material"] = english
            break

    print(f"파싱 결과: {item_text} -> {result}")
    return result

def parse_clothing_item(item_text: str) -> Dict[str, str]:
    """의류 아이템 텍스트에서 카테고리, 색상, 소재 추출 - 개선된 버전"""
    item_info = {"category_name": "", "color": "", "material": ""}

    print(f"파싱할 텍스트: {item_text}")  # 디버깅용

    # 실제 데이터셋 색상 (정확한 값)
    dataset_colors = ["Black", "White", "Gray", "Red", "Orange", "Pink", "Yellow", "Brown", "Green", "Blue", "Purple", "Beige", "Mixed"]

    # 한글-영어 색상 매핑 + 데이터셋 색상
    colors = [
        "빨간", "파란", "노란", "초록", "검은", "흰", "회색", "갈색", "분홍", "보라",
        "주황", "베이지", "네이비", "블랙", "화이트", "그레이"
    ] + dataset_colors
    color_pattern = r'\b(' + '|'.join(colors) + r')\b'

    # 실제 데이터셋 소재 (정확한 값)
    dataset_materials = [
        "Cotton", "Hemp", "cellulose fiber Others", "Silk", "Wool", "protein fiber Others",
        "Viscos rayon", "regenerated fiber Others", "Polyester", "Nylon", "Polyurethane", "synthetic fiber Others"
    ]

    # 한글-영어 소재 매핑 + 데이터셋 소재
    materials = [
        "면", "코튼", "폴리에스터", "울", "실크", "나일론", "비스코스", "레이온"
    ] + dataset_materials
    material_pattern = r'\b(' + '|'.join(materials) + r')\b'

    # 실제 데이터셋 카테고리 (정확한 값)
    dataset_categories = {
        "coat": "coat",
        "jacket": "jacket",
        "jumper": "jumper",
        "cardigan": "cardigan",
        "blouse": "blouse",
        "t-shirt": "t-shirt",
        "sweater": "sweater",
        "vest": "vest",
        "shirt": "shirt",
        "onepiece(dress)": "onepiece(dress)",
        "onepiece(jumpsuite)": "onepiece(jumpsuite)",
        "bottom": "bottom"
    }

    # 한글-영어 카테고리 매핑 + 데이터셋 카테고리
    categories = {
        # 한글 카테고리를 데이터셋 카테고리로 매핑
        "코트": "coat", "재킷": "jacket", "점퍼": "jumper", "가디건": "cardigan",
        "블라우스": "blouse", "티셔츠": "t-shirt", "스웨터": "sweater", "조끼": "vest",
        "셔츠": "shirt", "후드": "jumper", "후디": "jumper", "맨투맨": "jumper",
        "원피스": "onepiece(dress)", "점프수트": "onepiece(jumpsuite)",
        "바지": "bottom", "하의": "bottom", "팬츠": "bottom", "청바지": "bottom",
        "치마": "bottom", "슬랙스": "bottom", "반바지": "bottom", "스웻팬츠": "bottom",
        "면바지": "bottom",

        # 세부 카테고리 매핑 (구체적인 설명 포함)
        "체크 셔츠": "shirt", "체크셔츠": "shirt", "프린팅 티셔츠": "t-shirt",
        "프린팅티셔츠": "t-shirt", "프린트 티셔츠": "t-shirt", "그래픽 티셔츠": "t-shirt",
        "후디": "jumper", "후드티": "jumper", "후드 티셔츠": "jumper", "후드 스웨터": "jumper",
        "니트": "sweater", "니트 스웨터": "sweater", "카라 티셔츠": "t-shirt",
        "긴팔 티셔츠": "t-shirt", "반팔 티셔츠": "t-shirt", "민소매": "vest",
        "데님 재킷": "jacket", "청재킷": "jacket", "가죽 재킷": "jacket",
        "패딩": "jacket", "패딩 점퍼": "jacket", "다운 재킷": "jacket",
        "롱 코트": "coat", "트렌치 코트": "coat", "울 코트": "coat",

        # 하의 세부 매핑
        "청바지": "bottom", "데님": "bottom", "진": "bottom", "면바지": "bottom",
        "슬랙스": "bottom", "정장 바지": "bottom", "캐주얼 바지": "bottom",
        "트레이닝 팬츠": "bottom", "조거 팬츠": "bottom", "레깅스": "bottom",
        "미니스커트": "bottom", "롱스커트": "bottom", "플리츠 스커트": "bottom",

        # 영어 카테고리
        **dataset_categories,
        # 추가 영어 매핑
        "hoodie": "jumper", "sweatshirt": "jumper", "pants": "bottom", "jeans": "bottom",
        "skirt": "bottom", "shorts": "bottom", "trousers": "bottom", "slacks": "bottom",
        "dress": "onepiece(dress)", "sweatpants": "bottom", "check shirt": "shirt",
        "print t-shirt": "t-shirt", "graphic tee": "t-shirt", "polo shirt": "shirt",
        "dress shirt": "shirt", "casual shirt": "shirt", "denim jacket": "jacket",
        "leather jacket": "jacket", "down jacket": "jacket", "trench coat": "coat",
        "wool coat": "coat", "cardigan sweater": "cardigan", "knit sweater": "sweater"
    }

    # 개선된 카테고리 추출 (우선순위 적용 - 긴 키워드부터 매칭)
    item_lower = item_text.lower()

    # 키워드 길이 순으로 정렬하여 더 구체적인 매칭 우선
    sorted_categories = sorted(categories.items(), key=lambda x: len(x[0]), reverse=True)

    for korean_cat, english_cat in sorted_categories:
        if korean_cat.lower() in item_lower:
            item_info["category_name"] = english_cat
            print(f"카테고리 매칭: '{korean_cat}' -> '{english_cat}' (텍스트: {item_text})")
            break

    # 데이터셋 기반 색상 추출
    color_match = re.search(color_pattern, item_text, re.IGNORECASE)
    if color_match:
        color = color_match.group(1)
        # 데이터셋 색상으로 매핑
        color_mapping = {
            "빨간": "Red", "파란": "Blue", "블루": "Blue", "노란": "Yellow", "초록": "Green",
            "검은": "Black", "흰": "White", "화이트": "White", "회색": "Gray", "그레이": "Gray",
            "갈색": "Brown", "분홍": "Pink", "보라": "Purple", "주황": "Orange",
            "베이지": "Beige", "네이비": "Blue", "블랙": "Black"
        }
        mapped_color = color_mapping.get(color, color)
        # 데이터셋 색상 목록에 있는지 확인
        if mapped_color in dataset_colors:
            item_info["color"] = mapped_color
        else:
            item_info["color"] = color

    # 데이터셋 기반 소재 추출
    material_match = re.search(material_pattern, item_text, re.IGNORECASE)
    if material_match:
        material = material_match.group(1)
        # 데이터셋 소재로 매핑
        material_mapping = {
            "면": "Cotton", "코튼": "Cotton", "폴리에스터": "Polyester",
            "울": "Wool", "실크": "Silk", "나일론": "Nylon",
            "비스코스": "Viscos rayon", "레이온": "Viscos rayon"
        }
        mapped_material = material_mapping.get(material, material)
        # 데이터셋 소재 목록에 있는지 확인
        if mapped_material in dataset_materials:
            item_info["material"] = mapped_material
        else:
            item_info["material"] = material

    # 데이터셋 기반 fallback 처리
    if not item_info["category_name"]:
        # 상의 키워드 -> 데이터셋 상의 카테고리
        top_keywords = [
            "블레이저", "재킷", "셔츠", "블라우스", "티셔츠", "니트", "스웨터", "코트",
            "가디건", "조끼", "원피스", "점퍼",
            "blazer", "jacket", "shirt", "blouse", "t-shirt", "sweater", "coat",
            "cardigan", "vest", "dress", "jumper"
        ]
        bottom_keywords = [
            "바지", "청바지", "치마", "반바지", "하의", "팬츠",
            "pants", "jeans", "skirt", "shorts", "bottom", "trousers", "slacks"
        ]

        item_lower = item_text.lower()
        if any(keyword.lower() in item_lower for keyword in top_keywords):
            item_info["category_name"] = "t-shirt"  # 데이터셋 기본 상의
        elif any(keyword.lower() in item_lower for keyword in bottom_keywords):
            item_info["category_name"] = "bottom"  # 데이터셋 하의
        else:
            # 마지막 fallback: 상의/하의 키워드로 판단
            if "상의" in item_text or "top" in item_lower:
                item_info["category_name"] = "t-shirt"
            elif "하의" in item_text or "bottom" in item_lower:
                item_info["category_name"] = "bottom"
            else:
                item_info["category_name"] = "t-shirt"  # 최종 기본값

    # 데이터셋 기반 기본값 설정
    if not item_info["color"]:
        item_info["color"] = "Gray"  # 데이터셋 색상
    if not item_info["material"]:
        item_info["material"] = "Cotton"  # 데이터셋 소재

    print(f"파싱 결과: {item_info}")  # 디버깅용
    return item_info

def check_database_connection() -> bool:
    """데이터베이스 연결 상태 확인"""
    try:
        from database_manager import DatabaseManager
        db = DatabaseManager()
        return db.connect()
    except:
        return False

# 에러 핸들러
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.detail}
    )

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "Internal server error", "detail": str(exc)}
    )

if __name__ == "__main__":
    import uvicorn

    host = os.getenv("AI_SERVER_HOST", "localhost")

    print("의류 추천 AI API 서버 시작")
    print(f"API 문서: http://{host}:8000/docs")
    print(f"헬스 체크: http://{host}:8000/ai/health")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )