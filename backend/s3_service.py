import os
import boto3

from dotenv import load_dotenv
from botocore.config import Config

load_dotenv()

BUCKET_NAME = os.environ["S3_BUCKET_NAME"]

s3_client = boto3.client(
    "s3",
    endpoint_url=os.environ["S3_ENDPOINT_URL"],
    aws_access_key_id=os.environ["S3_ACCESS_KEY"],
    aws_secret_access_key=os.environ["S3_SECRET_KEY"],
    region_name=os.getenv("S3_REGION", "us-east-1"),
    config=Config(
        signature_version="s3v4",
        s3={"addressing_style": "path"}
    )
)


def upload_file(file, object_key, content_type):

    s3_client.upload_fileobj(
        file,
        BUCKET_NAME,
        object_key,
        ExtraArgs={
            "ContentType": content_type
        }
    )


def delete_file(object_key):

    s3_client.delete_object(
        Bucket=BUCKET_NAME,
        Key=object_key
    )


def generate_download_url(object_key):

    return s3_client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": BUCKET_NAME,
            "Key": object_key
        },
        ExpiresIn=300
    )


def list_buckets():

    response = s3_client.list_buckets()

    return [
        bucket["Name"]
        for bucket in response["Buckets"]
    ]