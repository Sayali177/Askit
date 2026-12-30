
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Sparkles,
  Send,
  FileText,
  BrainCircuit,
  Trash2,
  LoaderCircle
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

export default function AIAssistant() {

  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const chatEnd = useRef(null);

  useEffect(() => {
    api.get("/documents/")
      .then((response) => {
        setDocuments(response.data);
      })
      .catch(() => {
        toast.error("Unable to load documents");
      });
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loading]);

  const sendQuestion = async (event) => {

    event.preventDefault();

    const text = question.trim();

    if (!text || loading) return;

    if (documents.length === 0) {
      toast.error("Please upload a PDF first");
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: text
      }
    ]);

    setQuestion("");
    setLoading(true);

    try {

      const response = await api.post("/ai/ask", {
        question: text,
        document_id: selectedDocument
          ? Number(selectedDocument)
          : null
      });

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.answer,
          sources: response.data.sources || []
        }
      ]);

    } catch (error) {

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "Unable to generate an answer. Please check that the backend and Ollama are running."
        }
      ]);

      toast.error("AI request failed");

    } finally {

      setLoading(false);

    }
  };

  return (

    <motion.section
      className="ai-workspace"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >

      <div className="ai-header">

        <Sparkles size={36} />

        <div>
          <h2>Ask Askit AI</h2>
          <p>Turn your documents into conversations.</p>
        </div>

      </div>

      <div className="ai-toolbar">

        <div className="document-selector">

          <FileText size={20} />

          <select
            aria-label="Select document"
            value={selectedDocument}
            disabled={loading}
            onChange={(event) => {
              setSelectedDocument(event.target.value);
              setMessages([]);
            }}
          >

            <option value="">
              All documents
            </option>

            {documents.map((document) => (
              <option
                key={document.id}
                value={document.id}
              >
                {document.filename}
              </option>
            ))}

          </select>

        </div>

        <button
          className="clear-chat-btn"
          disabled={loading}
          onClick={() => setMessages([])}
        >
          <Trash2 size={18} />
          Clear chat
        </button>

      </div>

      <div className="chat-window">

        {messages.length === 0 && (

          <div className="chat-welcome">

            <BrainCircuit size={65} />

            <h2>How can I help you today?</h2>

            <p>
              Ask questions, explore topics and
              discover information from your PDFs.
            </p>

            <div className="suggested-questions">

              {[
                "Summarize this document",
                "What are the key topics?",
                "Explain the main concepts",
                "List important points"
              ].map((item) => (

                <button
                  key={item}
                  onClick={() => setQuestion(item)}
                >
                  {item}
                </button>

              ))}

            </div>

          </div>

        )}

        {messages.map((message, index) => (

          <motion.div
            key={index}
            className={`chat-message ${message.role}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >

            {message.role === "assistant" && (
              <div className="ai-avatar">
                <BrainCircuit size={23} />
              </div>
            )}

            <div className="message-bubble">

              <strong>
                {message.role === "user"
                  ? "You"
                  : "Askit AI"}
              </strong>

              <p>{message.content}</p>

              {message.sources?.length > 0 && (

                <div className="message-sources">

                  <small>Retrieved sources</small>

                  {message.sources.map((source, i) => (

                    <span
                      key={i}
                      className="source-tag"
                    >
                      <FileText size={14} />

                      {
                        documents.find(
                          (doc) =>
                            doc.id === source.document_id
                        )?.filename ||
                        `Document ${source.document_id}`
                      }

                      {" · Page "}
                      {source.page_number}

                    </span>

                  ))}

                </div>

              )}

            </div>

          </motion.div>

        ))}

        {loading && (

          <div className="ai-thinking">
            <LoaderCircle
              className="spinner"
              size={22}
            />
            Askit is thinking...
          </div>

        )}

        <div ref={chatEnd} />

      </div>

      <form
        className="chat-input"
        onSubmit={sendQuestion}
      >

        <input
          value={question}
          onChange={(event) =>
            setQuestion(event.target.value)
          }
          placeholder="Ask anything about your PDF..."
          maxLength={2000}
          disabled={loading}
          aria-label="Ask a question"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          aria-label="Send question"
        >

          {loading
            ? <LoaderCircle className="spinner" />
            : <Send size={22} />
          }

        </button>

      </form>

      <p className="ai-footer">
        Powered by Ollama, ChromaDB and RAG.
        AI responses may contain inaccuracies.
      </p>

    </motion.section>

  );
}
