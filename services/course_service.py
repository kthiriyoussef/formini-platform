import requests
from config.settings import COURSE_MS_URL

def get_all_courses():
    try:
        res = requests.get(COURSE_MS_URL)

        if res.status_code != 200:
            return []

        data = res.json()

        if isinstance(data, dict) and "content" in data:
            return data["content"]

        return data

    except Exception as e:
        print("Course MS error:", e)
        return []