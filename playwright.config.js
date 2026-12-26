export default {
  webServer: {
    command: "python -m uvicorn main:app --port 8123",
    url: "http://127.0.0.1:8123/api/status",
    reuseExistingServer: true,
  },
};
