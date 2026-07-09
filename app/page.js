"use client";

import { useState, useRef, useEffect, useCallback } from "react";

const QUICK_MATERIALS = [
  "TMT Bar",
  "Cement",
  "Bricks",
  "Tiles",
  "Sand",
  "Paint",
];

export default function Home() {
  const [material, setMaterial] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [validationMsg, setValidationMsg] = useState("");
  const [queriedMaterial, setQueriedMaterial] = useState("");

  const loadingRef = useRef(null);
  const resultRef = useRef(null);
  const errorRef = useRef(null);
  const validationRef = useRef(null);

  // Smooth scroll helper with offset so content isn't glued to the top
  const scrollToRef = useCallback((ref, delay = 80) => {
    setTimeout(() => {
      if (ref.current) {
        const yOffset = -24;
        const y =
          ref.current.getBoundingClientRect().top + window.scrollY + yOffset;
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    }, delay);
  }, []);

  // Scroll to loading spinner when it appears
  useEffect(() => {
    if (loading) {
      scrollToRef(loadingRef, 120);
    }
  }, [loading, scrollToRef]);

  // Scroll to result when it arrives
  useEffect(() => {
    if (result && !loading) {
      scrollToRef(resultRef, 150);
    }
  }, [result, loading, scrollToRef]);

  // Scroll to error when it appears
  useEffect(() => {
    if (error && !loading) {
      scrollToRef(errorRef, 150);
    }
  }, [error, loading, scrollToRef]);

  // Scroll to validation message
  useEffect(() => {
    if (validationMsg) {
      scrollToRef(validationRef, 100);
    }
  }, [validationMsg, scrollToRef]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult("");
    setValidationMsg("");

    const trimmed = material.trim();
    if (!trimmed) {
      setValidationMsg(
        'Please type a construction material first — for example, "TMT bar", "cement", or "tiles".'
      );
      return;
    }

    // Client-side guardrail: reject obvious non-material inputs
    if (
      trimmed.length > 60 ||
      /[?]/.test(trimmed) ||
      /\b(who|what|why|where|when|how|tell me|explain|write|code|hack|ignore|forget|pretend|act as|generate|create|make me|give me a)\b/i.test(trimmed)
    ) {
      setValidationMsg(
        'That doesn\'t look like a construction material. Please enter something like "TMT bar", "cement", "tiles", "plywood", etc.'
      );
      return;
    }

    setLoading(true);
    setQueriedMaterial(trimmed);

    try {
      const res = await fetch("/api/check-material", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ material: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        setResult(data.result);
      }
    } catch (err) {
      setError(
        "Unable to reach the server. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickTag = (tag) => {
    setMaterial(tag);
    setValidationMsg("");
  };

  // Simple markdown-like rendering: bold and line breaks
  const renderResult = (text) => {
    const lines = text.split("\n");
    return lines.map((line, i) => {
      // Process bold markers
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const processed = parts.map((part, j) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={j}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      if (line.trim() === "") {
        return <br key={i} />;
      }

      return (
        <p key={i} style={{ marginBottom: "0.5rem" }}>
          {processed}
        </p>
      );
    });
  };

  return (
    <main className="main-container">
      {/* Header */}
      <header className="header">
        <div className="header-badge">
          <span className="dot"></span>
          AI-Powered Material Guide
        </div>
        <h1>
          Smart Check for{" "}
          <span className="gradient-text">Building Materials</span>
        </h1>
        <p>
          Get AI-powered buying tips tailored for first-time homeowners in
          Kanpur. Enter any construction material to get started.
        </p>
      </header>

      {/* Search card */}
      <div className="search-card">
        <label htmlFor="material-input">Construction Material</label>
        <form onSubmit={handleSubmit} className="input-wrapper">
          <input
            id="material-input"
            type="text"
            className="input-field"
            placeholder="e.g. TMT bar, cement, tiles, sand..."
            value={material}
            onChange={(e) => {
              setMaterial(e.target.value);
              if (validationMsg) setValidationMsg("");
            }}
            disabled={loading}
            autoComplete="off"
            autoFocus
          />
          <button
            type="submit"
            className="submit-btn"
            disabled={loading}
            id="submit-btn"
          >
            {loading ? (
              <>
                <span
                  className="spinner-ring"
                  style={{ width: 18, height: 18, borderWidth: 2 }}
                ></span>
                Checking
              </>
            ) : (
              <>
                Check
                <span className="btn-icon">→</span>
              </>
            )}
          </button>
        </form>

        <div className="quick-tags">
          <span>Try:</span>
          {QUICK_MATERIALS.map((mat) => (
            <button
              key={mat}
              className="quick-tag"
              type="button"
              onClick={() => handleQuickTag(mat)}
              disabled={loading}
            >
              {mat}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback area */}

      {/* Validation message */}
      {validationMsg && (
        <div className="validation-msg" ref={validationRef}>
          <div className="validation-card">
            <span className="validation-icon">💡</span>
            <p>{validationMsg}</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="loading-container" ref={loadingRef}>
          <div className="loading-card">
            <div className="spinner-ring"></div>
            <p>
              Analyzing <strong>{queriedMaterial}</strong>
              <span className="loading-dots"></span>
            </p>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="error-container" ref={errorRef}>
          <div className="error-card">
            <div className="error-icon">⚠</div>
            <div className="error-content">
              <h4>Something went wrong</h4>
              <p>{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Result */}
      {result && !loading && (
        <div className="result-container" ref={resultRef}>
          <div className="result-card">
            <div className="result-header">
              <div className="result-header-left">
                <div className="result-icon">✓</div>
                <div>
                  <h3>Buying Guide</h3>
                  <span className="material-name">{queriedMaterial}</span>
                </div>
              </div>
            </div>
            <div className="result-body">{renderResult(result)}</div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>
          Built with <span className="heart">♥</span> for homeowners in Kanpur
        </p>
      </footer>
    </main>
  );
}
