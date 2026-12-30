import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  BrainCircuit,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Sparkles,
  FileText,
  ArrowRight,
  LoaderCircle
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function AuthForm({ isRegister = false }) {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {

      if (isRegister) {

        await api.post("/auth/register", form);

        toast.success("Account created successfully!");
        navigate("/login");

      } else {

        const response = await api.post("/auth/login", {
          email: form.email,
          password: form.password
        });

        sessionStorage.setItem(
          "token",
          response.data.access_token
        );

        toast.success("Welcome to Askit!");
        navigate("/dashboard");
      }

    } catch (error) {

      const detail = error.response?.data?.detail;

      toast.error(
        typeof detail === "string"
          ? detail
          : "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (

    <div className="auth-layout">

      <motion.section
        className="auth-hero"
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
      >

        <div className="brand">
          <BrainCircuit size={36} />
          <span>Askit</span>
        </div>

        <div className="hero-content">

          <motion.div
            className="hero-illustration"
            animate={{ y: [0, -12, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity
            }}
          >
            <FileText size={100} strokeWidth={1.3} />
            <Sparkles className="floating-sparkle" size={45} />
          </motion.div>

          <span className="hero-tag">
            Your AI-powered workspace
          </span>

          <h1>
            Your documents.
            <br />
            Smarter.
          </h1>

          <p>
            Discover a better way to organize,
            understand and interact with your documents.
          </p>

        </div>

        <span className="hero-footer">
          Organize · Explore · Understand
        </span>

      </motion.section>

      <motion.section
        className="auth-panel"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >

        <div className="auth-card">

          <div className="welcome-icon">
            <Sparkles size={28} />
          </div>

          <h2>
            {isRegister
              ? "Create your account"
              : "Welcome back!"}
          </h2>

          <p className="subtitle">
            {isRegister
              ? "Start your intelligent workspace today."
              : "Your intelligent workspace is waiting."}
          </p>

          <form onSubmit={handleSubmit}>

            {isRegister && (
              <>
                <label htmlFor="name">Full name</label>

                <div className="input-group">
                  <User size={19} />

                  <input
                    id="name"
                    name="name"
                    placeholder="Enter your name"
                    value={form.name}
                    onChange={handleChange}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
              </>
            )}

            <label htmlFor="email">Email address</label>

            <div className="input-group">
              <Mail size={19} />

              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <label htmlFor="password">Password</label>

            <div className="input-group">
              <Lock size={19} />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                minLength={isRegister ? 8 : 1}
                maxLength={128}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword
                  ? "Hide password"
                  : "Show password"}
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            <motion.button
              type="submit"
              className="primary-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              disabled={loading}
            >

              {loading ? (
                <LoaderCircle
                  size={20}
                  className="spinner"
                />
              ) : (
                <>
                  {isRegister
                    ? "Create account"
                    : "Sign in"}

                  <ArrowRight size={19} />
                </>
              )}

            </motion.button>

          </form>

          <p className="switch-auth">

            {isRegister
              ? "Already have an account? "
              : "New to Askit? "}

            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create account"}
            </Link>

          </p>

        </div>

      </motion.section>

    </div>
  );
}