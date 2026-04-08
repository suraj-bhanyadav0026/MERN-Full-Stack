const { createClient } = require('redis');

let redisClient;

const connectRedis = async () => {
  if (redisClient && redisClient.isOpen) return redisClient;
  redisClient = createClient({ url: process.env.REDIS_URL });
  redisClient.on('error', () => {});
  await redisClient.connect();
  return redisClient;
};

const getRedisClient = () => redisClient;

module.exports = { connectRedis, getRedisClient };
