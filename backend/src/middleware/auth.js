import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function requireAnalyst(req, res, next) {
  if (req.user?.role !== "analyst")
    return res.status(403).json({ error: "Analyst access required" });
  next();
}
export function canAccessBorrower(req, res, next) {
  const id = req.params.id || req.params.borrowerId;
  if (req.user.role === "analyst" || req.user.borrowerId === id) return next();
  return res.status(403).json({ error: "You cannot access this borrower" });
}
