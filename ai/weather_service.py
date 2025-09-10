import requests
import json
from typing import Dict, Optional
import os
from dotenv import load_dotenv
from datetime import datetime, timedelta

load_dotenv()

class WeatherService:
    def __init__(self):
        self.api_key = os.getenv('KMA_API_KEY')
        # KMA API Hub - 현재날씨 조회
        self.base_url = "https://apihub.kma.go.kr/api/typ01/url/kma_sfctm2.php"
        # KMA API Hub - 동네예보 (필요시 사용)
        self.forecast_url = "https://apihub.kma.go.kr/api/typ02/openApi/VilageFcstInfoService_2.0/getVilageFcst"
    
    def get_weather_by_stn_id(self, stn_id: str = "108") -> Optional[Dict]:
        """KMA API Hub로 지점별 현재 날씨 조회 (108=서울)"""
        # API 키가 없거나 테스트 모드일 때 더미 데이터 반환
        if not self.api_key or self.api_key == 'your-kma-api-key-here':
            print("⚠️ KMA API Hub 키가 없어 더미 데이터를 사용합니다.")
            return self._get_dummy_weather_data_by_stn(stn_id)
        
        try:
            params = {
                'authKey': self.api_key,
                'loc': stn_id,
                'help': '0'
            }
            
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
            
            # KMA API Hub 현재날씨 조회
            response = requests.get(self.base_url, params=params, headers=headers)
            response.raise_for_status()
            
            # KMA API Hub는 보통 텍스트나 XML로 응답
            data = response.text
            
            if not data or 'ERROR' in data.upper():
                print("⚠️ KMA API Hub 응답 오류, 더미 데이터를 사용합니다.")
                return self._get_dummy_weather_data_by_stn(stn_id)
            
            return self._format_kma_hub_data(data, stn_id)
            
        except requests.exceptions.RequestException as e:
            print(f"❌ KMA API Hub 요청 오류: {e}")
            print("⚠️ 더미 데이터로 대체합니다.")
            return self._get_dummy_weather_data_by_stn(stn_id)
        except Exception as e:
            print(f"❌ KMA API Hub 데이터 처리 오류: {e}")
            print("⚠️ 더미 데이터로 대체합니다.")
            return self._get_dummy_weather_data_by_stn(stn_id)
    
    def get_weather_from_address(self, address: str) -> Optional[Dict]:
        """주소에서 지점코드를 추출하여 KMA API Hub 날씨 조회"""
        stn_id = self._address_to_station_id(address)
        return self.get_weather_by_stn_id(stn_id)
    
    def _address_to_grid(self, address: str) -> tuple:
        """주소를 기상청 격자 좌표로 변환"""
        # 주요 지역별 기상청 격자 좌표 (nx, ny)
        grid_mappings = {
            '서울': (60, 127),
            '부산': (98, 76), 
            '대구': (89, 90),
            '인천': (55, 124),
            '광주': (58, 74),
            '대전': (67, 100),
            '울산': (102, 84),
            '세종': (66, 103),
            '수원': (60, 121),
            '성남': (63, 124),
            '고양': (57, 128),
            '용인': (64, 119),
            '안양': (59, 123),
            '부천': (56, 125),
            '의정부': (61, 130),
            '춘천': (73, 134),
            '원주': (76, 122),
            '강릉': (92, 131),
            '청주': (69, 107),
            '충주': (76, 114),
            '제천': (81, 118),
            '천안': (63, 110),
            '공주': (60, 103),
            '보령': (54, 100),
            '아산': (60, 110),
            '서산': (51, 110),
            '논산': (62, 97),
            '계룡': (65, 99),
            '당진': (54, 112),
            '전주': (63, 89),
            '군산': (56, 92),
            '익산': (60, 91),
            '정읍': (58, 83),
            '남원': (68, 80),
            '김제': (59, 88),
            '완주': (63, 89),
            '진안': (68, 88),
            '무주': (72, 93),
            '장수': (70, 85),
            '임실': (66, 84),
            '순창': (63, 79),
            '고창': (56, 80),
            '부안': (56, 87),
            '목포': (50, 67),
            '여수': (73, 66),
            '순천': (70, 70),
            '나주': (56, 71),
            '광양': (73, 70),
            '포항': (102, 94),
            '경주': (100, 91),
            '안동': (91, 106),
            '구미': (84, 96),
            '영주': (89, 111),
            '영천': (95, 93),
            '상주': (81, 102),
            '문경': (81, 106),
            '경산': (91, 90),
            '창원': (90, 77),
            '진주': (90, 75),
            '통영': (87, 68),
            '사천': (80, 71),
            '김해': (95, 77),
            '밀양': (92, 83),
            '거제': (90, 69),
            '양산': (97, 79),
            '제주': (52, 38),
            '서귀포': (52, 33),
            # 구별 세부 좌표 (서울)
            '강남': (61, 126),
            '서초': (61, 125),
            '송파': (62, 126),
            '강동': (63, 126),
            '영등포': (58, 126),
            '구로': (58, 125),
            '금천': (59, 124),
            '동작': (59, 125),
            '관악': (59, 124),
            '서대문': (59, 127),
            '마포': (59, 127),
            '은평': (59, 128),
            '노원': (61, 129),
            '도봉': (61, 129),
            '강북': (61, 128),
            '성북': (61, 127),
            '중랑': (62, 127),
            '동대문': (61, 127),
            '광진': (62, 126),
            '성동': (61, 127),
            '용산': (60, 126),
            '중구': (60, 127),
            '종로': (60, 127)
        }
        
        # 주소에서 지역명 찾기 (더 구체적인 것부터 먼저 검색)
        for region in sorted(grid_mappings.keys(), key=len, reverse=True):
            if region in address:
                return grid_mappings[region]
        
        # 기본값으로 서울 반환
        return (60, 127)
    
    def _address_to_station_id(self, address: str) -> str:
        """주소를 기상청 지점코드로 변환"""
        # 주요 지역별 기상청 지점코드 매핑
        station_mappings = {
            '서울': '108',
            '부산': '159', 
            '대구': '143',
            '인천': '112',
            '광주': '156',
            '대전': '133',
            '울산': '152',
            '세종': '239',
            '수원': '119',
            '춘천': '101',
            '강릉': '105',
            '청주': '131',
            '전주': '146',
            '포항': '138',
            '창원': '155',
            '제주': '184',
            '서귀포': '189',
            # 구별 세부 (서울은 모두 108로)
            '강남': '108',
            '서초': '108',
            '송파': '108',
            '강동': '108',
            '영등포': '108',
            '구로': '108',
            '금천': '108',
            '동작': '108',
            '관악': '108',
            '서대문': '108',
            '마포': '108',
            '은평': '108',
            '노원': '108',
            '도봉': '108',
            '강북': '108',
            '성북': '108',
            '중랑': '108',
            '동대문': '108',
            '광진': '108',
            '성동': '108',
            '용산': '108',
            '중구': '108',
            '종로': '108',
            # 기타 주요 지역
            '안양': '119',  # 수원과 같은 지역
            '부천': '112',  # 인천과 같은 지역
            '고양': '108',  # 서울과 같은 지역
            '용인': '119',  # 수원과 같은 지역
            '성남': '119',  # 수원과 같은 지역
        }
        
        # 주소에서 지역명 찾기 (더 구체적인 것부터 먼저 검색)
        for region in sorted(station_mappings.keys(), key=len, reverse=True):
            if region in address:
                return station_mappings[region]
        
        # 기본값으로 서울(108) 반환
        return '108'
    
    def _get_dummy_weather_data(self, nx: int, ny: int) -> Dict:
        """더미 날씨 데이터 생성 (API 키가 없을 때 사용)"""
        import random
        
        # 현재 계절에 맞는 기온 설정
        now = datetime.now()
        month = now.month
        
        # 계절별 기온 범위
        if month in [12, 1, 2]:  # 겨울
            temp_range = (-5, 10)
            precipitation_type = random.choice([0, 0, 0, 3])  # 대부분 맑음, 가끔 눈
        elif month in [3, 4, 5]:  # 봄
            temp_range = (10, 22)
            precipitation_type = random.choice([0, 0, 1])  # 대부분 맑음, 가끔 비
        elif month in [6, 7, 8]:  # 여름
            temp_range = (22, 35)
            precipitation_type = random.choice([0, 0, 1, 4])  # 맑음 또는 비/소나기
        else:  # 가을 (9, 10, 11)
            temp_range = (5, 20)
            precipitation_type = random.choice([0, 0, 0, 1])  # 대부분 맑음
        
        # 지역별 이름 매핑 (격자 좌표에서 추정)
        region_names = {
            (60, 127): "서울특별시",
            (98, 76): "부산광역시",
            (89, 90): "대구광역시",
            (55, 124): "인천광역시",
            (58, 74): "광주광역시",
            (67, 100): "대전광역시",
            (102, 84): "울산광역시"
        }
        
        region_name = region_names.get((nx, ny), f"격자좌표 ({nx}, {ny})")
        
        precipitation_names = {
            0: '맑음',
            1: '비',
            2: '비/눈',
            3: '눈',
            4: '소나기'
        }
        
        return {
            'city': region_name,
            'country': 'KR',
            'temperature': random.randint(*temp_range),
            'feels_like': random.randint(*temp_range),
            'humidity': random.randint(40, 80),
            'pressure': 1013,
            'weather_main': '맑음' if precipitation_type == 0 else '비/눈',
            'weather_description': precipitation_names.get(precipitation_type, '맑음'),
            'wind_speed': round(random.uniform(0, 8), 1),
            'wind_direction': random.randint(0, 360),
            'rainfall': random.uniform(0, 5) if precipitation_type in [1, 2, 4] else 0,
            'precipitation_type': precipitation_type,
            'visibility': 10,
            'raw_data': {'dummy': True, 'message': '더미 데이터입니다'}
        }
    
    def _get_dummy_weather_data_by_stn(self, stn_id: str) -> Dict:
        """지점코드용 더미 날씨 데이터 생성"""
        import random
        
        # 현재 계절에 맞는 기온 설정
        now = datetime.now()
        month = now.month
        
        # 계절별 기온 범위
        if month in [12, 1, 2]:  # 겨울
            temp_range = (-5, 10)
            precipitation_type = random.choice([0, 0, 0, 3])
        elif month in [3, 4, 5]:  # 봄
            temp_range = (10, 22)
            precipitation_type = random.choice([0, 0, 1])
        elif month in [6, 7, 8]:  # 여름
            temp_range = (22, 35)
            precipitation_type = random.choice([0, 0, 1, 4])
        else:  # 가을
            temp_range = (5, 20)
            precipitation_type = random.choice([0, 0, 0, 1])
        
        # 지점코드별 지역명 매핑
        station_names = {
            '108': '서울',
            '159': '부산',
            '143': '대구',
            '112': '인천',
            '156': '광주',
            '133': '대전',
            '152': '울산',
            '119': '수원',
            '184': '제주'
        }
        
        region_name = station_names.get(stn_id, f"지점{stn_id}")
        
        precipitation_names = {0: '맑음', 1: '비', 2: '비/눈', 3: '눈', 4: '소나기'}
        
        return {
            'city': region_name,
            'country': 'KR',
            'temperature': random.randint(*temp_range),
            'feels_like': random.randint(*temp_range),
            'humidity': random.randint(40, 80),
            'pressure': 1013,
            'weather_main': '맑음' if precipitation_type == 0 else '비/눈',
            'weather_description': precipitation_names.get(precipitation_type, '맑음'),
            'wind_speed': round(random.uniform(0, 8), 1),
            'wind_direction': random.randint(0, 360),
            'rainfall': random.uniform(0, 5) if precipitation_type in [1, 2, 4] else 0,
            'precipitation_type': precipitation_type,
            'visibility': 10,
            'raw_data': {'dummy': True, 'message': 'KMA API Hub 더미 데이터'}
        }
    
    def _format_kma_hub_data(self, data: str, stn_id: str) -> Dict:
        """KMA API Hub 응답을 포맷팅"""
        try:
            # KMA API Hub는 여러 형태로 응답할 수 있음 (CSV, XML, JSON 등)
            # 일단 기본적인 파싱 시도
            lines = data.strip().split('\n')
            
            if not lines:
                return {}
            
            # 첫 번째 줄이 헤더인 경우가 많음
            if len(lines) > 1:
                # CSV 형태로 가정하고 파싱
                headers = lines[0].split(',')
                values = lines[1].split(',') if len(lines) > 1 else []
                
                weather_data = {}
                for i, header in enumerate(headers):
                    if i < len(values):
                        weather_data[header.strip()] = values[i].strip()
            else:
                # 단일 라인 데이터
                weather_data = {'raw': data}
            
            # 지점코드별 지역명 매핑
            station_names = {
                '108': '서울',
                '159': '부산', 
                '143': '대구',
                '112': '인천',
                '156': '광주',
                '133': '대전',
                '152': '울산'
            }
            
            region_name = station_names.get(stn_id, f"지점{stn_id}")
            
            # 기본 구조로 변환 (실제 KMA API Hub 응답에 따라 조정 필요)
            return {
                'city': region_name,
                'country': 'KR',
                'temperature': int(float(weather_data.get('TMP', '20'))),
                'feels_like': int(float(weather_data.get('TMP', '20'))),
                'humidity': int(float(weather_data.get('REH', '50'))),
                'pressure': int(float(weather_data.get('PRS', '1013'))),
                'weather_main': weather_data.get('PTY', '맑음'),
                'weather_description': weather_data.get('PTY', '맑음'),
                'wind_speed': float(weather_data.get('WSD', '0')),
                'wind_direction': int(float(weather_data.get('VEC', '0'))),
                'rainfall': float(weather_data.get('RN1', '0')),
                'precipitation_type': 0,
                'visibility': 10,
                'raw_data': weather_data
            }
            
        except Exception as e:
            print(f"❌ KMA API Hub 데이터 파싱 오류: {e}")
            # 파싱 실패 시 더미 데이터 반환
            return self._get_dummy_weather_data_by_stn(stn_id)
    
    def _format_kma_data(self, data: Dict, nx: int, ny: int) -> Dict:
        """기상청 API 응답을 포맷팅"""
        try:
            if 'response' not in data or 'body' not in data['response']:
                return {}
            
            items = data['response']['body']['items']['item']
            
            # 기상청 데이터 카테고리별 파싱
            weather_info = {}
            for item in items:
                category = item['category']
                value = item['obsrValue']
                
                if category == 'T1H':  # 기온(℃)
                    weather_info['temperature'] = int(float(value))
                elif category == 'RN1':  # 1시간 강수량(mm)
                    weather_info['rainfall'] = float(value)
                elif category == 'UUU':  # 동서바람성분(m/s)
                    weather_info['wind_u'] = float(value)
                elif category == 'VVV':  # 남북바람성분(m/s)
                    weather_info['wind_v'] = float(value)
                elif category == 'REH':  # 습도(%)
                    weather_info['humidity'] = int(float(value))
                elif category == 'PTY':  # 강수형태(코드값)
                    weather_info['precipitation_type'] = int(float(value))
                elif category == 'VEC':  # 풍향(deg)
                    weather_info['wind_direction'] = int(float(value))
                elif category == 'WSD':  # 풍속(m/s)
                    weather_info['wind_speed'] = float(value)
            
            # 풍속 계산 (동서, 남북 성분으로부터)
            if 'wind_u' in weather_info and 'wind_v' in weather_info:
                import math
                wind_speed = math.sqrt(weather_info['wind_u']**2 + weather_info['wind_v']**2)
                weather_info['wind_speed'] = round(wind_speed, 1)
            
            # 강수형태를 텍스트로 변환
            precipitation_types = {
                0: '없음',
                1: '비',
                2: '비/눈',
                3: '눈',
                4: '소나기',
                5: '빗방울',
                6: '빗방울눈날림',
                7: '눈날림'
            }
            
            pty = weather_info.get('precipitation_type', 0)
            weather_description = precipitation_types.get(pty, '맑음')
            
            return {
                'city': f'격자좌표 ({nx}, {ny})',
                'country': 'KR',
                'temperature': weather_info.get('temperature', 20),
                'feels_like': weather_info.get('temperature', 20),  # 기상청은 체감온도 미제공
                'humidity': weather_info.get('humidity', 50),
                'pressure': 1013,  # 기상청 실황에서 기압 미제공 (기본값)
                'weather_main': '맑음' if pty == 0 else '비/눈',
                'weather_description': weather_description,
                'wind_speed': weather_info.get('wind_speed', 0),
                'wind_direction': weather_info.get('wind_direction', 0),
                'rainfall': weather_info.get('rainfall', 0),
                'precipitation_type': pty,
                'visibility': 10,  # 기상청 실황에서 가시거리 미제공 (기본값)
                'raw_data': data
            }
        except (KeyError, TypeError, ValueError) as e:
            print(f"❌ 기상청 데이터 포맷 오류: {e}")
            return {}
    
    def get_clothing_weather_context(self, weather_data: Dict) -> str:
        """기상청 날씨 데이터를 옷 추천에 적합한 컨텍스트로 변환"""
        if not weather_data:
            return "현재 날씨 정보를 가져올 수 없어 일반적인 계절 기준으로 추천합니다."
        
        temp = weather_data.get('temperature', 20)
        humidity = weather_data.get('humidity', 50)
        description = weather_data.get('weather_description', '맑음')
        wind_speed = weather_data.get('wind_speed', 0)
        rainfall = weather_data.get('rainfall', 0)
        precipitation_type = weather_data.get('precipitation_type', 0)
        
        # 지역명 추출 (격자좌표에서)
        city_info = weather_data.get('city', '현재 지역')
        
        context = f"📍 {city_info} 현재 날씨: 기온 {temp}°C, 습도 {humidity}%"
        
        if precipitation_type > 0:
            context += f", {description}"
            if rainfall > 0:
                context += f" (강수량: {rainfall}mm)"
        else:
            context += f", {description}"
        
        if wind_speed > 0:
            context += f", 풍속 {wind_speed}m/s"
        
        # 기온별 옷차림 가이드
        if temp >= 28:
            context += "\n🌡️ 매우 더운 날씨: 통풍성 좋은 린넨, 면 소재, 반팔, 반바지, 샌들 추천"
        elif temp >= 23:
            context += "\n☀️ 따뜻한 날씨: 얇은 긴팔, 반팔, 면바지, 가벼운 원피스 추천"
        elif temp >= 17:
            context += "\n🌤️ 쾌적한 날씨: 긴팔, 가벼운 가디건, 청바지, 스니커즈 추천"
        elif temp >= 12:
            context += "\n🍂 선선한 날씨: 얇은 니트, 가디건, 자켓, 긴바지 추천"
        elif temp >= 5:
            context += "\n🧥 쌀쌀한 날씨: 두꺼운 니트, 코트, 부츠, 목도리 추천"
        else:
            context += "\n🧤 추운 날씨: 패딩, 두꺼운 코트, 털모자, 장갑, 목도리 필수"
        
        # 습도에 따른 추가 가이드
        if humidity >= 80:
            context += "\n💧 습도 매우 높음: 속건성 소재, 통풍성 좋은 옷 필수"
        elif humidity >= 60:
            context += "\n💦 습도 높음: 면 소재나 기능성 원단 추천"
        
        # 강수 상황별 가이드
        if precipitation_type == 1 or precipitation_type == 4:  # 비, 소나기
            context += "\n☔ 비 오는 날: 우산 필수, 방수 소재 아우터, 빠르게 마르는 원단 추천"
        elif precipitation_type == 2 or precipitation_type == 3:  # 비/눈, 눈
            context += "\n❄️ 눈/진눈깨비: 방수 신발, 따뜻한 아우터, 미끄럼 방지 신발 추천"
        elif precipitation_type >= 5:  # 빗방울, 눈날림
            context += "\n🌨️ 날림 현상: 가벼운 우산이나 후드 준비 권장"
        
        # 바람에 따른 가이드
        if wind_speed >= 7:
            context += "\n💨 바람 강함: 바람막이 아우터, 단단히 고정되는 모자 추천"
        elif wind_speed >= 4:
            context += "\n🌬️ 바람 있음: 가벼운 바람막이나 재킷 추천"
        
        # 계절별 추가 팁
        now = datetime.now()
        month = now.month
        
        if month in [12, 1, 2]:  # 겨울
            context += "\n❄️ 겨울철: 레이어드 착장으로 체온 조절, 보온 소재 필수"
        elif month in [6, 7, 8]:  # 여름
            context += "\n☀️ 여름철: 자외선 차단, 시원한 소재, 수분 보충 중요"
        elif month in [3, 4, 5]:  # 봄
            context += "\n🌸 봄철: 일교차 큰 계절, 레이어드 코디 추천"
        elif month in [9, 10, 11]:  # 가을
            context += "\n🍂 가을철: 건조한 계절, 니트와 아우터 활용 시기"
        
        return context

# 테스트 함수
def test_weather_service():
    weather_service = WeatherService()
    
    print("KMA API Hub 테스트")
    print("=" * 50)
    
    # 서울 지점코드로 날씨 조회 테스트
    print("\n서울 지점(108) 날씨 조회 테스트")
    stn_id = "108"  # 서울
    weather = weather_service.get_weather_by_stn_id(stn_id)
    if weather:
        print(f"지점코드: {stn_id} ({weather['city']})")
        print(f"온도: {weather['temperature']}°C")
        print(f"습도: {weather['humidity']}%")
        print(f"날씨: {weather['weather_description']}")
        print(f"풍속: {weather['wind_speed']}m/s")
        
        print("\n옷 추천 컨텍스트:")
        context = weather_service.get_clothing_weather_context(weather)
        print(context)
    else:
        print("❌ 날씨 정보를 가져올 수 없습니다.")
        print("💡 KMA_API_KEY가 설정되어 있는지 확인하세요.")
    
    print("\n" + "=" * 50)
    
    # 주소에서 날씨 조회 테스트
    test_addresses = [
        "서울특별시 강남구 역삼동",
        "부산광역시 해운대구",
        "대전광역시 유성구",
        "경기도 수원시"
    ]
    
    for address in test_addresses:
        print(f"\n주소 기반 날씨 조회 테스트: {address}")
        stn_id = weather_service._address_to_station_id(address)
        print(f"추출된 지점코드: {stn_id}")
        
        weather = weather_service.get_weather_from_address(address)
        if weather:
            print(f"지역: {weather['city']}, 온도: {weather['temperature']}°C, 날씨: {weather['weather_description']}")
        else:
            print("❌ 날씨 조회 실패")

if __name__ == "__main__":
    test_weather_service()