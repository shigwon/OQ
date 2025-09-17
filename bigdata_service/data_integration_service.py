import asyncio
import aiohttp
import json
from typing import Dict, List, Optional
import requests
from datetime import datetime

class BigDataIntegrationService:
    """빅데이터와 AI 추천 시스템 통합 서비스"""

    def __init__(self, hadoop_api_url: str, current_service_url: str):
        self.hadoop_api_url = hadoop_api_url  # 하둡 EC2의 데이터 API URL
        self.current_service_url = current_service_url  # 현재 서비스 URL
        self.session = None

    async def initialize(self):
        """비동기 HTTP 세션 초기화"""
        self.session = aiohttp.ClientSession()

    async def close(self):
        """세션 정리"""
        if self.session:
            await self.session.close()

    async def get_bigdata_recommendations(self, tpo_info: Dict, user_preferences: Dict) -> Dict:
        """하둡 빅데이터에서 실제 의류 추천 가져오기"""
        try:
            request_data = {
                'tpo_info': tpo_info,
                'user_preferences': user_preferences,
                'limit': 10,  # 최대 10개 아이템
                'include_images': True
            }

            async with self.session.post(
                f"{self.hadoop_api_url}/api/v1/clothing/recommendations",
                json=request_data,
                timeout=aiohttp.ClientTimeout(total=30)
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return self._process_bigdata_response(data)
                else:
                    print(f"하둡 API 응답 오류: {response.status}")
                    return self._get_fallback_recommendations(tpo_info, user_preferences)

        except Exception as e:
            print(f"빅데이터 연동 오류: {e}")
            return self._get_fallback_recommendations(tpo_info, user_preferences)

    def _process_bigdata_response(self, data: Dict) -> Dict:
        """하둡에서 받은 데이터를 AI 에이전트 형식으로 변환"""
        if not data.get('success', False):
            return {'recommendations': []}

        processed_recommendations = []
        bigdata_items = data.get('recommendations', [])

        # 상의/하의 조합으로 재구성
        tops = [item for item in bigdata_items if '상의' in item.get('category', '')]
        bottoms = [item for item in bigdata_items if '하의' in item.get('category', '')]

        # 조합 생성 (최대 3개 코디)
        for i in range(min(3, max(len(tops), len(bottoms)))):
            top = tops[i % len(tops)] if tops else None
            bottom = bottoms[i % len(bottoms)] if bottoms else None

            if top or bottom:
                combo_items = []
                combo_title_parts = []

                if top:
                    combo_items.append({
                        'category': '상의',
                        'item': top['item'],
                        'color': top['color'],
                        'material': top['material'],
                        'image_url': top.get('image_url', '')
                    })
                    combo_title_parts.append(f"{top['color']} {top['item']}")

                if bottom:
                    combo_items.append({
                        'category': '하의',
                        'item': bottom['item'],
                        'color': bottom['color'],
                        'material': bottom['material'],
                        'image_url': bottom.get('image_url', '')
                    })
                    combo_title_parts.append(f"{bottom['color']} {bottom['item']}")

                recommendation = {
                    'title': " + ".join(combo_title_parts),
                    'description': '빅데이터 기반 맞춤 추천',
                    'items': combo_items,
                    'styling_tips': self._generate_styling_tips_from_bigdata(combo_items),
                    'tpo_reason': '실제 패션 데이터를 기반으로 한 최적의 조합입니다.',
                    'source': 'bigdata'
                }

                processed_recommendations.append(recommendation)

        return {'recommendations': processed_recommendations}

    def _generate_styling_tips_from_bigdata(self, items: List[Dict]) -> str:
        """빅데이터 아이템 기반 스타일링 팁 생성"""
        tips = []

        materials = [item.get('material', '') for item in items]
        colors = [item.get('color', '') for item in items]

        # 소재 기반 팁
        if any('cotton' in mat.lower() for mat in materials):
            tips.append("면 소재로 편안하고 자연스러운 착용감을 제공합니다.")

        # 색상 조합 팁
        if len(set(colors)) == 1:
            tips.append("동일한 색상 톤으로 통일감 있는 스타일을 연출할 수 있습니다.")
        elif 'black' in [c.lower() for c in colors] and 'white' in [c.lower() for c in colors]:
            tips.append("블랙과 화이트의 클래식한 조합으로 세련된 느낌을 줍니다.")

        return " ".join(tips) if tips else "실제 패션 데이터를 기반으로 선별된 조합입니다."

    def _get_fallback_recommendations(self, tpo_info: Dict, user_preferences: Dict) -> Dict:
        """하둡 연결 실패 시 기본 추천"""
        fallback_recommendations = [
            {
                'title': '베이직 캐주얼 코디',
                'description': '기본적이고 무난한 스타일',
                'items': [
                    {
                        'category': '상의',
                        'item': '기본 티셔츠',
                        'color': '화이트',
                        'material': '면'
                    },
                    {
                        'category': '하의',
                        'item': '청바지',
                        'color': '네이비',
                        'material': '데님'
                    }
                ],
                'styling_tips': '기본적인 캐주얼 스타일로 어디에나 잘 어울립니다.',
                'tpo_reason': '다양한 상황에 무난하게 입을 수 있는 베이직한 조합입니다.',
                'source': 'fallback'
            }
        ]

        return {'recommendations': fallback_recommendations}

    async def hybrid_recommendations(self, tpo_info: Dict, user_preferences: Dict) -> Dict:
        """빅데이터와 AI 추천을 결합한 하이브리드 추천"""
        try:
            # 1. 빅데이터에서 실제 의류 정보 가져오기
            bigdata_result = await self.get_bigdata_recommendations(tpo_info, user_preferences)
            bigdata_recommendations = bigdata_result.get('recommendations', [])

            # 2. AI 에이전트의 기존 추천 로직도 활용
            # (기존 AI 에이전트에서 생성된 추천과 빅데이터 추천을 조합)

            # 3. 최종 추천 조합 생성
            final_recommendations = []

            # 빅데이터 추천 우선 사용 (실제 의류 이미지와 메타데이터)
            final_recommendations.extend(bigdata_recommendations[:2])

            # AI 추천으로 보완 (다양성 확보)
            if len(final_recommendations) < 3:
                ai_recommendations = self._get_ai_recommendations(tpo_info, user_preferences)
                final_recommendations.extend(ai_recommendations[:3-len(final_recommendations)])

            return {
                'success': True,
                'recommendations': final_recommendations,
                'data_sources': {
                    'bigdata_count': len(bigdata_recommendations),
                    'total_count': len(final_recommendations)
                }
            }

        except Exception as e:
            print(f"하이브리드 추천 오류: {e}")
            return self._get_fallback_recommendations(tpo_info, user_preferences)

    def _get_ai_recommendations(self, tpo_info: Dict, user_preferences: Dict) -> List[Dict]:
        """기존 AI 추천 로직 호출"""
        # 기존 AI 에이전트의 추천 로직을 여기서 호출하거나
        # 미리 정의된 템플릿 기반 추천을 생성
        return [
            {
                'title': 'AI 스마트 추천',
                'description': 'AI 분석 기반 맞춤 코디',
                'items': [
                    {
                        'category': '상의',
                        'item': 'AI 추천 셔츠',
                        'color': user_preferences.get('colors', ['블루'])[0] if user_preferences.get('colors') else '블루',
                        'material': '면 혼방'
                    },
                    {
                        'category': '하의',
                        'item': 'AI 추천 팬츠',
                        'color': '블랙',
                        'material': '폴리에스터'
                    }
                ],
                'styling_tips': 'AI가 분석한 최적의 조합으로 스타일리시한 연출이 가능합니다.',
                'tpo_reason': f"AI 분석 결과 {tpo_info.get('occasion', '해당 상황')}에 가장 적합한 스타일입니다.",
                'source': 'ai'
            }
        ]

# Flask/FastAPI와 연동하는 엔드포인트
class BigDataClothingAPI:
    """빅데이터 의류 추천 API"""

    def __init__(self, hadoop_api_url: str):
        self.integration_service = BigDataIntegrationService(
            hadoop_api_url=hadoop_api_url,
            current_service_url="http://localhost:8000"  # 현재 서비스 URL
        )

    async def get_recommendations_endpoint(self, request_data: Dict) -> Dict:
        """추천 API 엔드포인트"""
        try:
            await self.integration_service.initialize()

            tpo_info = request_data.get('tpo_info', {})
            user_preferences = request_data.get('user_preferences', {})

            # 하이브리드 추천 실행
            result = await self.integration_service.hybrid_recommendations(
                tpo_info, user_preferences
            )

            await self.integration_service.close()
            return result

        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'recommendations': []
            }

# 사용 예시 및 테스트
async def test_bigdata_integration():
    """빅데이터 연동 테스트"""
    hadoop_api_url = "http://your-hadoop-ec2-ip:8080"  # 실제 하둡 EC2 API URL

    api = BigDataClothingAPI(hadoop_api_url)

    test_request = {
        'tpo_info': {
            'time': '저녁',
            'place': '레스토랑',
            'occasion': '데이트'
        },
        'user_preferences': {
            'colors': ['black', 'white', 'navy'],
            'gender': '여성',
            'style_preference': '클래식'
        }
    }

    result = await api.get_recommendations_endpoint(test_request)
    print("=== 빅데이터 통합 추천 결과 ===")
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    # 테스트 실행
    asyncio.run(test_bigdata_integration())