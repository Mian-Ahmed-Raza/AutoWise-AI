"""
Database connection and models for AutoWise AI
"""
import logging
import re
from datetime import datetime
from typing import Optional, List, Dict, Any
import mysql.connector
from mysql.connector import Error
import sys
from pathlib import Path

# Add parent to path for config
sys.path.insert(0, str(Path(__file__).parent.parent))
from config import DB_CONFIG

logger = logging.getLogger(__name__)


class Database:
    """MySQL database connection manager."""
    
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._connection = None
        return cls._instance
    
    def connect(self) -> Optional[mysql.connector.MySQLConnection]:
        """Establish database connection."""
        if self._connection is not None and self._connection.is_connected():
            return self._connection
        
        try:
            # First try to connect without database to create it if needed
            config_without_db = {k: v for k, v in DB_CONFIG.items() if k != 'database'}
            conn = mysql.connector.connect(**config_without_db)
            
            # Create database if not exists
            db_name = DB_CONFIG['database']
            if not re.fullmatch(r'[A-Za-z0-9_]+', db_name or ''):
                logger.error('Refusing unsafe database name')
                return None
            cursor = conn.cursor()
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}`")
            cursor.close()
            conn.close()
            
            # Now connect to the database
            self._connection = mysql.connector.connect(**DB_CONFIG)
            logger.info("Database connection established")
            return self._connection
            
        except Error as e:
            logger.warning(f"Database connection failed: {e}")
            return None
    
    def get_connection(self) -> Optional[mysql.connector.MySQLConnection]:
        """Get current connection or create new one."""
        if self._connection is None or not self._connection.is_connected():
            return self.connect()
        return self._connection
    
    def close(self):
        """Close database connection."""
        if self._connection and self._connection.is_connected():
            self._connection.close()
            logger.info("Database connection closed")
    
    def execute_query(self, query: str, params: tuple = None) -> Optional[List]:
        """Execute a SELECT query and return results."""
        conn = self.get_connection()
        if conn is None:
            return None
        
        try:
            cursor = conn.cursor(dictionary=True)
            cursor.execute(query, params or ())
            results = cursor.fetchall()
            cursor.close()
            return results
        except Error as e:
            logger.error(f"Query execution error: {e}")
            return None
    
    def execute_insert(self, query: str, params: tuple = None) -> Optional[int]:
        """Execute an INSERT query and return the last insert ID."""
        conn = self.get_connection()
        if conn is None:
            return None
        
        try:
            cursor = conn.cursor()
            cursor.execute(query, params or ())
            conn.commit()
            last_id = cursor.lastrowid
            cursor.close()
            return last_id
        except Error as e:
            logger.error(f"Insert execution error: {e}")
            return None
    
    def execute_update(self, query: str, params: tuple = None) -> bool:
        """Execute an UPDATE or DELETE query."""
        conn = self.get_connection()
        if conn is None:
            return False
        
        try:
            cursor = conn.cursor()
            cursor.execute(query, params or ())
            conn.commit()
            affected = cursor.rowcount
            cursor.close()
            return affected > 0
        except Error as e:
            logger.error(f"Update execution error: {e}")
            return False


def init_database():
    """Initialize database tables."""
    db = Database()
    conn = db.get_connection()
    
    if conn is None:
        logger.warning("Cannot initialize database - connection failed")
        return False
    
    try:
        cursor = conn.cursor()
        
        # Prediction History table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS prediction_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(255) NOT NULL,
                make VARCHAR(100),
                model VARCHAR(100),
                year INT,
                engine INT,
                mileage INT,
                transmission VARCHAR(50),
                fuel VARCHAR(50),
                body VARCHAR(50),
                city VARCHAR(100),
                registered VARCHAR(100),
                predicted_price DECIMAL(15, 2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_session (session_id),
                INDEX idx_created (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)
        
        # Anonymous Sessions table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS anonymous_sessions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                session_id VARCHAR(255) UNIQUE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)
        
        conn.commit()
        cursor.close()
        logger.info("Database tables initialized successfully")
        return True
        
    except Error as e:
        logger.error(f"Database initialization error: {e}")
        return False


# Singleton instance
database = Database()