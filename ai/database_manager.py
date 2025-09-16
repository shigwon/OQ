import mysql.connector
from mysql.connector import Error
import json
from typing import Dict, List, Optional
import os
from dotenv import load_dotenv

load_dotenv()

class DatabaseManager:
    def __init__(self):
        self.host = os.getenv('DB_HOST', 'localhost')
        self.port = 3306
        self.database = 'oq_db'
        self.user = 'ssafy'
        self.password = 'ssafy'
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