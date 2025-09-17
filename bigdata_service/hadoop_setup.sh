#!/bin/bash

# ================================================
# 하둡 클러스터 EC2 설치 및 설정 스크립트
# ================================================

set -e

echo "🚀 하둡 클러스터 설치를 시작합니다..."

# 시스템 업데이트
echo "📦 시스템 업데이트 중..."
sudo apt-get update -y
sudo apt-get upgrade -y

# Java 8 설치 (하둡 요구사항)
echo "☕ Java 8 설치 중..."
sudo apt-get install -y openjdk-8-jdk

# 환경 변수 설정
echo "🔧 환경 변수 설정 중..."
echo 'export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64' >> ~/.bashrc
echo 'export PATH=$PATH:$JAVA_HOME/bin' >> ~/.bashrc
source ~/.bashrc

# Hadoop 사용자 생성
echo "👤 Hadoop 사용자 생성 중..."
sudo adduser --disabled-password --gecos "" hadoop
sudo usermod -aG sudo hadoop

# SSH 키 설정 (패스워드 없는 로그인)
echo "🔑 SSH 키 설정 중..."
sudo -u hadoop ssh-keygen -t rsa -P '' -f /home/hadoop/.ssh/id_rsa
sudo -u hadoop cat /home/hadoop/.ssh/id_rsa.pub >> /home/hadoop/.ssh/authorized_keys
sudo -u hadoop chmod 0600 /home/hadoop/.ssh/authorized_keys

# Hadoop 다운로드 및 설치
echo "⬇️ Hadoop 다운로드 중..."
cd /opt
sudo wget https://archive.apache.org/dist/hadoop/common/hadoop-3.3.4/hadoop-3.3.4.tar.gz
sudo tar -xzf hadoop-3.3.4.tar.gz
sudo mv hadoop-3.3.4 hadoop
sudo chown -R hadoop:hadoop /opt/hadoop

# Hadoop 환경 설정
echo "⚙️ Hadoop 설정 중..."
sudo -u hadoop bash << 'EOF'
# Hadoop 환경 변수 설정
echo 'export HADOOP_HOME=/opt/hadoop' >> ~/.bashrc
echo 'export HADOOP_CONF_DIR=$HADOOP_HOME/etc/hadoop' >> ~/.bashrc
echo 'export PATH=$PATH:$HADOOP_HOME/bin:$HADOOP_HOME/sbin' >> ~/.bashrc
echo 'export HDFS_NAMENODE_USER=hadoop' >> ~/.bashrc
echo 'export HDFS_DATANODE_USER=hadoop' >> ~/.bashrc
echo 'export HDFS_SECONDARYNAMENODE_USER=hadoop' >> ~/.bashrc
echo 'export YARN_RESOURCEMANAGER_USER=hadoop' >> ~/.bashrc
echo 'export YARN_NODEMANAGER_USER=hadoop' >> ~/.bashrc
source ~/.bashrc

# Java 경로 설정
echo 'export JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64' >> /opt/hadoop/etc/hadoop/hadoop-env.sh
EOF

# Spark 설치
echo "⚡ Spark 설치 중..."
cd /opt
sudo wget https://archive.apache.org/dist/spark/spark-3.4.1/spark-3.4.1-bin-hadoop3.tgz
sudo tar -xzf spark-3.4.1-bin-hadoop3.tgz
sudo mv spark-3.4.1-bin-hadoop3 spark
sudo chown -R hadoop:hadoop /opt/spark

# Spark 환경 설정
sudo -u hadoop bash << 'EOF'
echo 'export SPARK_HOME=/opt/spark' >> ~/.bashrc
echo 'export PATH=$PATH:$SPARK_HOME/bin:$SPARK_HOME/sbin' >> ~/.bashrc
source ~/.bashrc
EOF

# Python 및 필요 패키지 설치
echo "🐍 Python 환경 설정 중..."
sudo apt-get install -y python3 python3-pip
sudo pip3 install pyspark pandas numpy requests aiohttp

# 하둡 설정 파일 생성
echo "📝 Hadoop 설정 파일 생성 중..."

# core-site.xml
sudo -u hadoop cat > /opt/hadoop/etc/hadoop/core-site.xml << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <property>
        <name>fs.defaultFS</name>
        <value>hdfs://localhost:9000</value>
    </property>
    <property>
        <name>hadoop.tmp.dir</name>
        <value>/opt/hadoop/tmp</value>
    </property>
</configuration>
EOF

# hdfs-site.xml
sudo -u hadoop cat > /opt/hadoop/etc/hadoop/hdfs-site.xml << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <property>
        <name>dfs.replication</name>
        <value>1</value>
    </property>
    <property>
        <name>dfs.namenode.name.dir</name>
        <value>/opt/hadoop/data/namenode</value>
    </property>
    <property>
        <name>dfs.datanode.data.dir</name>
        <value>/opt/hadoop/data/datanode</value>
    </property>
    <property>
        <name>dfs.webhdfs.enabled</name>
        <value>true</value>
    </property>
</configuration>
EOF

# yarn-site.xml
sudo -u hadoop cat > /opt/hadoop/etc/hadoop/yarn-site.xml << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <property>
        <name>yarn.nodemanager.aux-services</name>
        <value>mapreduce_shuffle</value>
    </property>
    <property>
        <name>yarn.nodemanager.resource.memory-mb</name>
        <value>4096</value>
    </property>
    <property>
        <name>yarn.scheduler.maximum-allocation-mb</name>
        <value>4096</value>
    </property>
</configuration>
EOF

# 데이터 디렉토리 생성
echo "📁 데이터 디렉토리 생성 중..."
sudo -u hadoop mkdir -p /opt/hadoop/data/namenode
sudo -u hadoop mkdir -p /opt/hadoop/data/datanode
sudo -u hadoop mkdir -p /opt/hadoop/tmp

# HDFS 포맷
echo "💾 HDFS 포맷 중..."
sudo -u hadoop /opt/hadoop/bin/hdfs namenode -format -force

# 서비스 포트 열기 (보안 그룹에서도 설정 필요)
echo "🔓 방화벽 설정 중..."
sudo ufw allow 9000   # HDFS
sudo ufw allow 9870   # NameNode Web UI
sudo ufw allow 8088   # YARN Resource Manager
sudo ufw allow 19888  # MapReduce Job History
sudo ufw allow 7077   # Spark Master
sudo ufw allow 8080   # Spark Master Web UI
sudo ufw allow 4040   # Spark Application UI

# 서비스 시작 스크립트 생성
echo "🚀 서비스 시작 스크립트 생성 중..."
sudo -u hadoop cat > /home/hadoop/start-hadoop.sh << 'EOF'
#!/bin/bash
source ~/.bashrc

echo "🚀 Hadoop 및 Spark 서비스 시작 중..."

# HDFS 시작
$HADOOP_HOME/sbin/start-dfs.sh

# YARN 시작
$HADOOP_HOME/sbin/start-yarn.sh

# 잠시 대기
sleep 5

# Spark 마스터 시작
$SPARK_HOME/sbin/start-master.sh

# Spark 워커 시작
$SPARK_HOME/sbin/start-worker.sh spark://localhost:7077

echo "✅ 모든 서비스가 시작되었습니다!"
echo "📊 웹 UI 접속 정보:"
echo "   - HDFS: http://$(curl -s ifconfig.me):9870"
echo "   - YARN: http://$(curl -s ifconfig.me):8088"
echo "   - Spark: http://$(curl -s ifconfig.me):8080"

# 서비스 상태 확인
echo "🔍 서비스 상태 확인:"
jps
EOF

sudo -u hadoop chmod +x /home/hadoop/start-hadoop.sh

# 중지 스크립트 생성
sudo -u hadoop cat > /home/hadoop/stop-hadoop.sh << 'EOF'
#!/bin/bash
source ~/.bashrc

echo "🛑 Hadoop 및 Spark 서비스 중지 중..."

# Spark 서비스 중지
$SPARK_HOME/sbin/stop-worker.sh
$SPARK_HOME/sbin/stop-master.sh

# YARN 중지
$HADOOP_HOME/sbin/stop-yarn.sh

# HDFS 중지
$HADOOP_HOME/sbin/stop-dfs.sh

echo "✅ 모든 서비스가 중지되었습니다!"
EOF

sudo -u hadoop chmod +x /home/hadoop/stop-hadoop.sh

# 의류 데이터 업로드 디렉토리 생성
echo "👗 의류 데이터 디렉토리 생성 중..."
sudo -u hadoop bash << 'EOF'
source ~/.bashrc

# Hadoop 서비스 임시 시작 (디렉토리 생성용)
$HADOOP_HOME/sbin/start-dfs.sh
sleep 10

# HDFS에 의류 데이터 디렉토리 생성
$HADOOP_HOME/bin/hdfs dfs -mkdir -p /clothing_data/images/상의
$HADOOP_HOME/bin/hdfs dfs -mkdir -p /clothing_data/images/하의
$HADOOP_HOME/bin/hdfs dfs -mkdir -p /clothing_data/metadata
$HADOOP_HOME/bin/hdfs dfs -mkdir -p /clothing_data/processed

# 권한 설정
$HADOOP_HOME/bin/hdfs dfs -chmod -R 755 /clothing_data

echo "✅ HDFS 디렉토리 생성 완료!"

# 서비스 중지
$HADOOP_HOME/sbin/stop-dfs.sh
EOF

echo "🎉 하둡 클러스터 설치가 완료되었습니다!"
echo ""
echo "📋 다음 단계:"
echo "1. 'sudo su - hadoop' 명령으로 hadoop 사용자로 전환"
echo "2. './start-hadoop.sh' 명령으로 서비스 시작"
echo "3. 의류 데이터 업로드 스크립트 실행"
echo ""
echo "🌐 웹 UI 접속 (서비스 시작 후):"
echo "   - HDFS: http://[EC2-IP]:9870"
echo "   - YARN: http://[EC2-IP]:8088"
echo "   - Spark: http://[EC2-IP]:8080"
echo ""
echo "⚠️  주의: EC2 보안 그룹에서 다음 포트들을 열어주세요:"
echo "   9000, 9870, 8088, 19888, 7077, 8080, 4040"