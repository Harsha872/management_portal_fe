import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer "))
    return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    req.user = { ...decoded, _id: decoded.id };
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user.role !== "ADMIN")
    return res.status(403).json({ message: "Admin access required" });
  next();
};

export const adminOrTeamLead = (req, res, next) => {
  if (req.user.role !== "ADMIN" && req.user.role !== "TEAM_LEAD")
    return res.status(403).json({ message: "Admin or Team Lead access required" });
  next();
};