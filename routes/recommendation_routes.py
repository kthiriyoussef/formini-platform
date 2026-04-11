from flask import Blueprint, request, jsonify
from services.course_service import get_all_courses
from config.db import user_recommendations, user_feedback
from datetime import datetime

recommendation_bp = Blueprint("recommendation", __name__)


# =========================
# RECOMMENDATION ENGINE
# =========================
@recommendation_bp.route("/recommend", methods=["POST"])
def recommend():

    data = request.json or {}

    user_id = data.get("userId", "anonymous")
    level = (data.get("level") or "").upper()
    keywords = data.get("keywords", [])

    courses = get_all_courses()
    results = []

    for c in courses:

        if not isinstance(c, dict):
            continue

        score = 0

        title = (c.get("title") or "").lower()
        desc = (c.get("description") or "").lower()
        course_level = (c.get("level") or "").upper()

        rating = float(c.get("rating") or 0)
        enrolled = int(c.get("enrolledStudents") or 0)

        # LEVEL
        if level and course_level == level:
            score += 50

        # KEYWORDS
        for kw in keywords:
            kw = kw.lower()
            if kw in title:
                score += 20
            if kw in desc:
                score += 10

        # POPULARITY
        score += min(enrolled / 200, 20)

        # RATING
        score += rating * 4

        if score > 10:
            results.append({
                "course": c,
                "score": round(score, 2)
            })

    results.sort(key=lambda x: x["score"], reverse=True)

    # =========================
    # SAVE TO MONGODB
    # =========================
    user_recommendations.insert_one({
        "userId": user_id,
        "level": level,
        "keywords": keywords,
        "results": results,
        "createdAt": datetime.utcnow()
    })

    return jsonify(results)


# =========================
# FEEDBACK
# =========================
@recommendation_bp.route("/feedback", methods=["POST"])
def feedback():

    data = request.json

    user_feedback.insert_one({
        "userId": data.get("userId"),
        "courseId": data.get("courseId"),
        "liked": data.get("liked", True),
        "createdAt": datetime.utcnow()
    })

    return jsonify({"message": "saved"})