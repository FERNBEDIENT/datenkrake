FROM mcr.microsoft.com/playwright/python:v1.62.0-noble
RUN pip install --no-cache-dir playwright==1.62.0 pillow==11.* && \
    fc-list | grep -qi "noto color emoji" || (apt-get update && apt-get install -y --no-install-recommends fonts-noto-color-emoji fonts-dejavu && rm -rf /var/lib/apt/lists/*)
WORKDIR /app
