pipeline {
    agent any
    environment {
        AWS_REGION  = 'ap-south-1'
        PROJECT     = 'netflix-clone'
        ECS_CLUSTER = 'netflix-clone-cluster'
        ECS_SERVICE = 'netflix-clone-service'
        IMAGE_TAG   = "${env.BUILD_NUMBER}"
    }
    stages {
        stage('Code') {
            steps { git url: 'https://github.com/<your-user>/netflix-clone.git', branch: 'main' }
        }
        stage('Install') {
            steps { sh 'npm install --no-audit --no-fund' }
        }
        stage('Build Image') {
            steps { sh 'docker build --build-arg APP_VERSION=$IMAGE_TAG -t $PROJECT:$IMAGE_TAG .' }
        }
        stage('Push To ECR') {
            steps {
                withCredentials([[$class: 'AmazonWebServicesCredentialsBinding', credentialsId: 'aws-creds']]) {
                    sh '''
                      ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
                      REGISTRY=$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com
                      aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $REGISTRY
                      docker tag $PROJECT:$IMAGE_TAG $REGISTRY/$PROJECT:$IMAGE_TAG
                      docker tag $PROJECT:$IMAGE_TAG $REGISTRY/$PROJECT:latest
                      docker push $REGISTRY/$PROJECT:$IMAGE_TAG
                      docker push $REGISTRY/$PROJECT:latest
                    '''
                }
            }
        }
        stage('Deploy To ECS') {
            steps {
                withCredentials([[$class: 'AmazonWebServicesCredentialsBinding', credentialsId: 'aws-creds']]) {
                    sh '''
                      aws ecs update-service --region $AWS_REGION --cluster $ECS_CLUSTER --service $ECS_SERVICE --force-new-deployment
                      aws ecs wait services-stable --region $AWS_REGION --cluster $ECS_CLUSTER --services $ECS_SERVICE
                    '''
                }
            }
        }
    }
    post {
        success { echo 'Netflix clone deployed to ECS Fargate.' }
        failure { echo 'Pipeline failed - check stage logs.' }
    }
}
