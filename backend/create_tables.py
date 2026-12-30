from database import Base, engine
from models import User
from sqlalchemy import inspect, text

with engine.connect() as connection:
    print("Connected database:",
          connection.execute(
              text("SELECT current_database()")
          ).scalar())

Base.metadata.create_all(bind=engine)

print("Available tables:", inspect(engine).get_table_names())