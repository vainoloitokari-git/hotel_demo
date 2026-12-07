pipeline {
    agent { label 'hotel-windows' }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install dependencies') {
            steps {
                dir('hotel_system') {
                    script {
                        if (isUnix()) {
                            sh 'npm ci'
                        } else {
                            bat 'npm ci'
                        }
                    }
                }
            }
        }

        stage('Test') {
            steps {
                dir('hotel_system') {
                    script {
                        if (isUnix()) {
                            sh 'npm test'
                        } else {
                            bat 'npm test'
                        }
                    }
                }
            }
        }

        stage('Lint') {
            steps {
                dir('hotel_system') {
                    script {
                        if (isUnix()) {
                            sh 'npm run lint'
                        } else {
                            bat 'npm run lint'
                        }
                    }
                }
            }
        }

        stage('Build') {
            steps {
                dir('hotel_system') {
                    script {
                        if (isUnix()) {
                            sh 'npm run build'
                        } else {
                            bat 'npm run build'
                        }
                    }
                }
            }
        }

        stage('Deploy') {
            steps {
                script {
                    if (isUnix()) {
                        sh 'docker compose -f hotel_system/docker-compose.yml up --build -d'
                    } else {
                        bat 'docker compose -f hotel_system/docker-compose.yml up --build -d'
                    }
                }
            }
        }
    }

    post {
        success {
            echo 'Jenkins pipeline completed: tests, lint, build and Docker deployment succeeded.'
        }
        failure {
            echo 'Jenkins pipeline failed. Review the failed stage and console output.'
        }
    }
}
