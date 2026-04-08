import json
import logging
import os
import re
import signal
import time
from datetime import datetime

from pymongo import MongoClient, ReturnDocument
from redis import Redis

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('worker')

RUNNING = True


def handle_signal(signum, _frame):
    global RUNNING
    RUNNING = False


signal.signal(signal.SIGTERM, handle_signal)
signal.signal(signal.SIGINT, handle_signal)

mongo = MongoClient(os.getenv('MONGODB_URI'), maxPoolSize=20)
db = mongo.get_default_database() if mongo.get_default_database() else mongo['ai_tasks']
tasks = db['tasks']
worker_pid = str(os.getpid())
redis_url = os.getenv('REDIS_URL')
redis_client = None


def operation_result(operation, text):
    if operation == 'uppercase':
        return text.upper()
    if operation == 'lowercase':
        return text.lower()
    if operation == 'reverse':
        return text[::-1]
    if operation == 'word_count':
        words = re.findall(r"\b\w+\b", text)
        sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
        return {
            'word_count': len(words),
            'character_count': len(text),
            'sentence_count': len(sentences),
            'unique_words': len(set(w.lower() for w in words)),
        }
    raise ValueError('unsupported operation')


def process_job(job):
    task_id = job['taskId']
    doc = tasks.find_one_and_update(
        {'_id': __import__('bson').ObjectId(task_id), 'status': {'$in': ['pending', 'running']}},
        {'$set': {'status': 'running', 'workerPid': worker_pid, 'updatedAt': datetime.utcnow()},
         '$push': {'logs': {'timestamp': datetime.utcnow(), 'level': 'info', 'message': 'Task picked by worker'}}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        return
    started = time.time()
    try:
        result = operation_result(doc['operation'], doc['input'])
        elapsed = int((time.time() - started) * 1000)
        tasks.update_one({'_id': doc['_id']}, {'$set': {'status': 'success', 'result': result, 'processingTimeMs': elapsed, 'updatedAt': datetime.utcnow()}, '$push': {'logs': {'timestamp': datetime.utcnow(), 'level': 'info', 'message': 'Task completed successfully'}}})
    except Exception as err:
        tasks.update_one({'_id': doc['_id']}, {'$set': {'status': 'failed', 'updatedAt': datetime.utcnow()}, '$push': {'logs': {'timestamp': datetime.utcnow(), 'level': 'error', 'message': f'Task failed: {err}'}}})


def poll_mongo_pending():
    doc = tasks.find_one_and_update(
        {'status': 'pending'},
        {'$set': {'status': 'running', 'workerPid': worker_pid, 'updatedAt': datetime.utcnow()}, '$push': {'logs': {'timestamp': datetime.utcnow(), 'level': 'warn', 'message': 'Fallback mode: picked from MongoDB pending queue'}}},
        sort=[('createdAt', 1)],
        return_document=ReturnDocument.AFTER,
    )
    if doc:
        process_job({'taskId': str(doc['_id'])})


while RUNNING:
    try:
        if not redis_client:
            redis_client = Redis.from_url(redis_url, decode_responses=True)
            redis_client.ping()
            logger.info('Connected to redis')

        item = redis_client.blpop('tasks', timeout=5)
        if item:
            _, payload = item
            process_job(json.loads(payload))
    except Exception:
        redis_client = None
        poll_mongo_pending()
        time.sleep(5)

logger.info('Worker shutdown complete')
