from py_eureka_client import eureka_client
from config.settings import EUREKA_SERVER, APP_NAME, PORT

def register_eureka():
    eureka_client.init(
        eureka_server=EUREKA_SERVER,
        app_name=APP_NAME,
        instance_port=PORT,
        instance_host="localhost"
    )