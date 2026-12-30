
pipeline {
    agent any

    environment {
        REACT_APP_BACKEND_URL = 'http://localhost:8000'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Docker Images') {
            steps {
                sh 'docker compose build'
            }
        }

        stage('Deploy Containers') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'gemini-api-key',
                        variable: 'GEMINI_API_KEY'
                    )
                ]) {
                    sh 'docker compose up -d backend frontend'
                }
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    echo "Checking backend..."

                    for i in $(seq 1 12); do
                        if curl -fsS http://backend:8000/docs; then
                            echo "Backend is healthy!"
                            break
                        fi

                        if [ "$i" -eq 12 ]; then
                            echo "Backend health check failed!"
                            exit 1
                        fi

                        sleep 5
                    done

                    echo "Checking frontend..."
                    curl -f http://frontend:80

                    echo "Both services are up!"
                '''
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f'
        }
    }
}
