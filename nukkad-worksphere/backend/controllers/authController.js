import User     from "../models/user.js";
import LoginLog from "../models/loginLog.js";
import bcrypt   from "bcryptjs";
import jwt      from "jsonwebtoken";

export const register = async (req, res) => {
  const { fullName, username, password } = req.body;
  try {
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "Username already taken" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({ fullName, username, password: hashedPassword, role: "EMPLOYEE" });
    res.json({ message: "Account created successfully", username: newUser.username });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const login = async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.status === "INACTIVE")
      return res.status(403).json({ message: "Your account is currently inactive. Please contact your administrator." });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // Mark online
    user.isOnline = true;
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    const log = await LoginLog.create({ userId: user._id, ipAddress: req.ip, device: req.headers["user-agent"] });

    // Check if this is first login today
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayLoginCount = await LoginLog.countDocuments({
      userId: user._id,
      loginTime: { $gte: todayStart },
    });
    const isFirstLoginToday = todayLoginCount <= 1;

    res.json({
      token,
      role:               user.role,
      logId:              log._id,
      isFirstLoginToday,
      mustChangePassword: user.mustChangePassword,  // frontend forces password change if true
      user: {
        id:                 user._id,
        fullName:           user.fullName,
        username:           user.username,
        role:               user.role,
        email:              user.email,
        phone:              user.phone,
        department:         user.department,
        jobTitle:           user.jobTitle,
        address:            user.address,
        status:             user.status,
        joinDate:           user.joinDate,
        mustChangePassword: user.mustChangePassword,
        teamLead:           user.teamLead,
      },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const logout = async (req, res) => {
  const { logId } = req.body;
  try {
    if (logId) await LoginLog.findByIdAndUpdate(logId, { logoutTime: new Date() });
    // Mark offline
    await User.findByIdAndUpdate(req.user?.id, { isOnline: false });
    res.json({ message: "Logged out successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Current password is incorrect" });
    user.password           = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;  // clear the flag after first change
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateProfile = async (req, res) => {
  const { fullName, email, phone, address } = req.body;
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { fullName, email, phone, address },
      { new: true }
    ).select("-password");
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
