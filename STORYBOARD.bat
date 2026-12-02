@echo off
cd /d %~dp0
python render.py sheet --gpu
if not exist qa mkdir qa
copy /y out\storyboard.jpg qa\storyboard.jpg
git add qa/storyboard.jpg
git -c user.name=Farhan -c user.email=farhan@users.noreply.github.com commit -m "QA: storyboard"
git push
pause
