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

import mysql.connector
from mysql.connector import Error
from typing import Dict, List, Optional
from dotenv import load_dotenv

load_dotenv()

class DatabaseManager:
    def __init__(self):
        # .env 파일에서 DB 설정 읽기
        self.host = os.getenv('DB_HOST', 'localhost')
        self.port = int(os.getenv('DB_PORT', '3307'))
        self.database = os.getenv('DB_NAME', 'oq_db')
        self.user = os.getenv('DB_USERNAME', 'ssafy')
        self.password = os.getenv('DB_PASSWORD', 'ssafy')
        self.connection = None

    def connect(self):
        try:
            self.connection = mysql.connector.connect(
                host=self.host,
                port=self.port,
                database=self.database,
                user=self.user,
                password=self.password,
                charset='utf8mb4',
                use_unicode=True,
                ssl_disabled=False,  # SSL 활성화
                autocommit=True,
                sql_mode='',
                auth_plugin='mysql_native_password',  # 인증 플러그인 지정
                init_command="SET SESSION character_set_results=utf8mb4;"
            )
            print("MySQL 데이터베이스 연결 성공")
            return True
        except Error as e:
            print(f"MySQL 연결 오류: {e}")
            return False

    def disconnect(self):
        if self.connection and self.connection.is_connected():
            self.connection.close()
            print("MySQL 연결 종료")

    def execute_query(self, query: str, params: tuple = None) -> Optional[List]:
        cursor = None
        try:
            cursor = self.connection.cursor(dictionary=True, buffered=True)
            cursor.execute(query, params or ())
            
            if query.strip().upper().startswith('SELECT') or query.strip().upper().startswith('SHOW') or query.strip().upper().startswith('DESCRIBE'):
                result = cursor.fetchall()
                return result
            else:
                self.connection.commit()
                return None
                
        except Error as e:
            print(f"쿼리 실행 오류: {e}")
            if self.connection:
                self.connection.rollback()
            return None
        finally:
            if cursor:
                cursor.close()

    def get_user_by_name(self, name: str) -> Optional[Dict]:
        """이름으로 사용자 정보 조회"""
        query = "SELECT * FROM users WHERE name = %s"
        result = self.execute_query(query, (name,))
        return result[0] if result else None

    def get_all_users(self) -> List[Dict]:
        """모든 사용자 조회"""
        query = "SELECT user_id, name, id, email, gender, address FROM users LIMIT 10"
        result = self.execute_query(query)
        return result or []

    def get_all_tables(self) -> List[str]:
        """데이터베이스의 모든 테이블 조회"""
        query = "SHOW TABLES"
        result = self.execute_query(query)
        if result:
            return [list(row.values())[0] for row in result]
        return []

    def get_table_columns(self, table_name: str) -> List[Dict]:
        """특정 테이블의 컬럼 정보 조회"""
        query = f"DESCRIBE {table_name}"
        result = self.execute_query(query)
        return result or []

    def get_chat_history(self, user_id: int, chat_session_id: int = None, limit: int = 50) -> List[Dict]:
        """
        사용자의 대화 히스토리 조회

        Args:
            user_id: 사용자 ID
            chat_session_id: 채팅 세션 ID (None이면 최신 활성 세션)
            limit: 조회할 메시지 수 제한

        Returns:
            대화 히스토리 리스트 (시간순 정렬)
        """
        try:
            # chat_session_id가 없으면 최신 활성 세션 찾기
            if chat_session_id is None:
                session_query = """
                    SELECT chat_session_id
                    FROM chat_sessions
                    WHERE user_id = %s AND is_active = 1
                    ORDER BY updated_at DESC
                    LIMIT 1
                """
                session_result = self.execute_query(session_query, (user_id,))

                if not session_result:
                    print(f"활성 채팅 세션을 찾을 수 없습니다: user_id={user_id}")
                    return []

                chat_session_id = session_result[0]['chat_session_id']

            # 대화 히스토리 조회
            history_query = """
                SELECT
                    cm.chat_message_id,
                    cm.sender_type,
                    cm.message_content,
                    cm.created_at,
                    cs.session_title
                FROM chat_messages cm
                JOIN chat_sessions cs ON cm.chat_session_id = cs.chat_session_id
                WHERE cs.user_id = %s AND cm.chat_session_id = %s
                ORDER BY cm.created_at ASC
                LIMIT %s
            """

            messages = self.execute_query(history_query, (user_id, chat_session_id, limit))

            print(f"대화 히스토리 조회 완료: user_id={user_id}, session_id={chat_session_id}, count={len(messages) if messages else 0}")
            return messages or []

        except Exception as e:
            print(f"대화 히스토리 조회 실패: {e}")
            return []

    def save_chat_message(self, chat_session_id: int, sender_type: str, message_content: str) -> bool:
        """
        새로운 채팅 메시지 저장

        Args:
            chat_session_id: 채팅 세션 ID
            sender_type: 발신자 타입 ('User' 또는 'AI')
            message_content: 메시지 내용

        Returns:
            저장 성공 여부
        """
        try:
            # 메시지 저장
            insert_query = """
                INSERT INTO chat_messages (chat_session_id, sender_type, message_content, created_at)
                VALUES (%s, %s, %s, NOW())
            """

            self.execute_query(insert_query, (chat_session_id, sender_type, message_content))

            # 세션 업데이트 시간 갱신
            update_session_query = """
                UPDATE chat_sessions
                SET updated_at = NOW(), is_active = 1
                WHERE chat_session_id = %s
            """
            self.execute_query(update_session_query, (chat_session_id,))

            print(f"채팅 메시지 저장 완료: session_id={chat_session_id}, sender={sender_type}")
            return True

        except Exception as e:
            print(f"채팅 메시지 저장 실패: {e}")
            return False

    def create_or_get_chat_session(self, user_id: int, session_title: str = "AI 추천 상담") -> Optional[int]:
        """
        채팅 세션 생성 또는 기존 활성 세션 반환

        Returns:
            chat_session_id
        """
        try:
            # 기존 활성 세션 확인
            check_query = """
                SELECT chat_session_id
                FROM chat_sessions
                WHERE user_id = %s AND is_active = 1
                ORDER BY updated_at DESC
                LIMIT 1
            """
            existing_session = self.execute_query(check_query, (user_id,))

            if existing_session:
                return existing_session[0]['chat_session_id']

            # 새 세션 생성
            insert_query = """
                INSERT INTO chat_sessions (user_id, session_title, is_active, created_at, updated_at)
                VALUES (%s, %s, 1, NOW(), NOW())
            """
            self.execute_query(insert_query, (user_id, session_title))

            # 생성된 세션 ID 조회
            last_id_query = "SELECT LAST_INSERT_ID() as id"
            result = self.execute_query(last_id_query)

            if result:
                return result[0]['id']
            return None

        except Exception as e:
            print(f"채팅 세션 생성/조회 실패: {e}")
            return None

    def get_all_style_categories(self) -> List[Dict]:
        """모든 스타일 카테고리 조회"""
        query = """
            SELECT style_category_id, category_name, display_name, description
            FROM style_categories
            WHERE is_active = 1
            ORDER BY category_name
        """
        result = self.execute_query(query)
        return result or []

    def get_user_style_preferences(self, user_id: int) -> List[Dict]:
        """사용자 스타일 선호도 조회"""
        query = """
            SELECT sc.style_category_id, sc.category_name, sc.display_name, sc.description
            FROM user_style_preferences usp
            JOIN style_categories sc ON usp.style_category_id = sc.style_category_id
            WHERE usp.user_id = %s AND sc.is_active = 1
            ORDER BY sc.category_name
        """
        result = self.execute_query(query, (user_id,))
        return result or []

def test_database_connection():
    """데이터베이스 연결 및 사용자 조회 테스트"""
    db = DatabaseManager()

    if db.connect():
        print("데이터베이스 테이블 조회 중...")
        tables = db.get_all_tables()
        print(f"테이블 목록: {tables}")

        if 'users' in tables:
            print("\nusers 테이블 구조:")
            columns = db.get_table_columns('users')
            for col in columns:
                print(f"  - {col['Field']}: {col['Type']}")

            print("\n등록된 사용자 목록:")
            users = db.get_all_users()
            if users:
                for user in users:
                    print(f"  - 이름: {user.get('name', 'N/A')}, ID: {user.get('id', 'N/A')}")
                return users[0]  # 첫 번째 사용자 반환
            else:
                print("등록된 사용자가 없습니다.")
        else:
            print("users 테이블을 찾을 수 없습니다.")

        db.disconnect()

    return None

if __name__ == "__main__":
    test_database_connection()