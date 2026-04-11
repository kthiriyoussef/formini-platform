from flask import Flask
from routes.recommendation_routes import recommendation_bp
from eureka_client import register_eureka

app = Flask(__name__)

app.register_blueprint(recommendation_bp, url_prefix="/api/recommend")


if __name__ == "__main__":
    # register to Eureka
    register_eureka()

    print("🚀 Recommendation MS running on port 5000")
    app.run(host="0.0.0.0", port=5000, debug=True)