import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(header);
  if (!match) return res.status(401).json({ error: "Authentication required" });
  try {
    req.user = jwt.verify(match[1], process.env.JWT_SECRET, {
      issuer: "loan-risk-demo",
      audience: "loan-risk-ui",
      algorithms: ["HS256"],
    });
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireAnalyst(req, res, next) {
  if (req.user?.role !== "analyst")
    return res.status(403).json({ error: "Analyst access required" });
  return next();
}

export function canAccessBorrower(req, res, next) {
  const id = req.params.id || req.params.borrowerId;
  if (
    req.user?.role === "analyst" ||
    (req.user?.role === "borrower" && req.user.borrowerId === id)
  )
    return next();
  return res.status(403).json({ error: "You cannot access this borrower" });
}
