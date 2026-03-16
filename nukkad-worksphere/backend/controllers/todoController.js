import TodoItem from "../models/todoItem.js";

export const getTodos = async (req, res) => {
  try {
    const todos = await TodoItem.find({ user: req.user._id }).sort({ done: 1, createdAt: -1 });
    res.json(todos);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createTodo = async (req, res) => {
  try {
    const todo = await TodoItem.create({ ...req.body, user: req.user._id });
    res.json(todo);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateTodo = async (req, res) => {
  try {
    const update = { ...req.body };
    if (req.body.done === true) update.doneAt = new Date();
    if (req.body.done === false) update.doneAt = null;
    const todo = await TodoItem.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      update,
      { new: true }
    );
    if (!todo) return res.status(404).json({ message: "Todo not found" });
    res.json(todo);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteTodo = async (req, res) => {
  try {
    await TodoItem.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.json({ message: "Deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// For admin: get todos summary per employee
export const getEmployeeTodoStats = async (req, res) => {
  try {
    const stats = await TodoItem.aggregate([
      { $group: {
        _id: "$user",
        total:  { $sum: 1 },
        done:   { $sum: { $cond: ["$done", 1, 0] } },
        pending:{ $sum: { $cond: ["$done", 0, 1] } },
      }},
    ]);
    res.json(stats);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
