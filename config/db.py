from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017")

db = client["recommendation_db"]

user_recommendations = db["user_recommendations"]
user_feedback = db["user_feedback"]