FROM python:3.12.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app/site
COPY workspace/ /app/site/
RUN python3 scripts/build.py --release releases/1.4.0.json --output public/stable && python3 scripts/build.py --release releases/1.4.1.json --output dist
