export const authenticateApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
  const expectedApiKey = process.env.API_KEY;

  // If no API_KEY is set in environment, allow requests (useful for early dev/testing), or enforce if set
  if (expectedApiKey && apiKey !== expectedApiKey) {
    return res.status(401).json({
      message: 'Unauthorized: Invalid or missing API key',
    });
  }

  next();
};
