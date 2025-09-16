"""
의류 추천 AI 에이전트 REST API 서버
FastAPI를 사용한 프론트엔드 통신 인터페이스
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any
import os
import json
from dotenv import load_dotenv

from clothing_recommendation_agent import ClothingRecommendationAgent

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
def get_agent(user_name: str) -> ClothingRecommendationAgent:
    """사용자별 에이전트 인스턴스 가져오기"""
    if user_name not in agent_instances:
        try:
            api_key = os.getenv("GMS_API_KEY")
            if not api_key:
                raise HTTPException(status_code=500, detail="GMS API 키가 설정되지 않았습니다")
            
            agent = ClothingRecommendationAgent(api_key, user_name)
            agent_instances[user_name] = agent
            
        except ValueError as e:
            raise HTTPException(status_code=404, detail=f"사용자를 찾을 수 없습니다: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"에이전트 생성 실패: {str(e)}")
    
    return agent_instances[user_name]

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

@app.post("/ai/recommendation", response_model=RecommendationResponse)
async def get_recommendation(request: RecommendationRequest):
    """의류 추천 요청"""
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

def parse_agent_response(response: str) -> Dict[str, Any]:
    """에이전트 응답을 구조화된 데이터로 파싱"""
    
    # 기본 응답 구조
    parsed = {
        "raw_response": response,
        "type": "text",
        "recommendations": [],
        "tpo_analysis": None,
        "user_preferences": None,
        "requires_selection": False,
        "requires_clarification": False
    }
    
    # 원본 응답을 그대로 반환
    parsed["type"] = "raw_text"
    parsed["full_response"] = response
    
    return parsed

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
    return ErrorResponse(error=exc.detail, detail=str(exc))

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    return ErrorResponse(error="Internal server error", detail=str(exc))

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