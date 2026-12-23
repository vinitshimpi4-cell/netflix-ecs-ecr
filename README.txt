Netflix-style UI learning project ON AWS ECS FARGATE + ECR
=======================================
One YAML file creates all AWS infrastructure. The app itself is a
Node.js/Express server (like NoteNest) serving your Netflix
index.html, packaged as a Docker image in ECR, run by ECS Fargate
behind an Application Load Balancer.

FILES
-----
netflix-ecs.yaml  THE one file: CloudFormation template (20 resources)
index.html        Netflix-style UI learning project page
app.js            Express server: GET / serves index.html,
                  GET /health returns JSON (ALB health check)
package.json      express dependency, npm start
Dockerfile        multi-stage node:20-alpine, port 3000, healthcheck
Jenkinsfile       optional CI/CD: build -> push ECR -> deploy ECS
README.txt        this guide

WHY 3 STEPS? ECS runs a Docker image from ECR - the image must be
pushed once before the service can start. The YAML creates the ECR
repo + ECS service; you push the image; then redeploy. After that,
every new push + force-deployment updates the live site.

STEP 1 - CREATE INFRASTRUCTURE (GUI, ONE FILE)
----------------------------------------------
AWS Console > region Asia Pacific (Mumbai) ap-south-1 >
CloudFormation > Create stack > With new resources (standard) >
Upload a template file > select netflix-ecs.yaml (the file itself,
NOT the zip) > Next > stack name: netflix-ecs > Next >
tick "I acknowledge that AWS CloudFormation might create IAM
resources" > Next > Submit.
Wait for CREATE_COMPLETE (~3-5 min). It creates: VPC + 2 public
subnets + IGW, security groups, ECR repo "netflix-clone", ECS
cluster "netflix-clone-cluster", Fargate service
"netflix-clone-service" (0.25 vCPU / 512 MB), ALB + target group
(health check /health), log group, IAM execution role.
NOTE: ECS tasks will show errors at first (image not in ECR yet) -
expected. Open the Outputs tab and copy EcrRepositoryUri + AppUrl.

STEP 2 - BUILD + PUSH IMAGE TO ECR
----------------------------------
On any machine with Docker + AWS CLI configured (your PC, or the
Jenkins EC2 from the earlier lab):
  aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com
  docker build -t netflix-clone:latest .
  docker tag netflix-clone:latest <EcrRepositoryUri>:latest
  docker push <EcrRepositoryUri>:latest
(<EcrRepositoryUri> looks like
123456789012.dkr.ecr.ap-south-1.amazonaws.com/netflix-clone)
GUI alternative: ECR console > netflix-clone > View push commands -
AWS shows these exact commands with your account filled in.

STEP 3 - START THE SERVICE + OPEN THE APP
-----------------------------------------
ECS console > Clusters > netflix-clone-cluster >
netflix-clone-service > Update service > tick
"Force new deployment" > Update.
Wait ~2 minutes until 1/1 tasks running and target group healthy,
then open AppUrl from CloudFormation Outputs:
  http://netflix-clone-alb-xxxxxxxx.ap-south-1.elb.amazonaws.com
Netflix-style UI learning project is live. Health check: <AppUrl>/health

UPDATES (CI/CD)
---------------
Manual: change code > docker build/tag/push :latest > ECS Update
service > Force new deployment.
Automated: use the included Jenkinsfile (Pipeline job). It builds,
pushes to ECR with the build number + latest, and forces an ECS
deployment. Needs Jenkins plugins: Pipeline, AWS Credentials,
credentials ID "aws-creds", and Docker + AWS CLI on the agent.

COST WARNING
------------
ALB + Fargate charge hourly (~small, but not free-tier): ALB is
usually the bigger part. Delete the stack when done practising:
CloudFormation > netflix-ecs > Delete. (ECR repo with images may
need emptying first: ECR > netflix-clone > delete images, then
delete the stack again.)

TROUBLESHOOTING
---------------
- Tasks keep stopping / CannotPullContainerError: image not pushed
  yet, or tag is not :latest. Do Step 2, then Step 3.
- AppUrl 503: no healthy targets yet - wait, check ECS service
  Events + target group health; container must answer /health.
- Stack ROLLBACK: Events tab > Status reason. Common: ALB name or
  ECR repo already exists from a previous attempt - delete the old
  one or change ProjectName parameter.
- Template format error: you uploaded the ZIP, not the .yaml file.

LOCAL TEST (optional)
---------------------
  npm install
  npm start          -> http://localhost:3000
  docker build -t netflix-clone . && docker run -p 3000:3000 netflix-clone
