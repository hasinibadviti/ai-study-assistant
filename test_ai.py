import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

# 1. Load the secret API key from the .env file
load_dotenv()

# 2. Initialize the latest Gemini model
llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite")

# 3. Ask a test question
response = llm.invoke("Explain what RAG is in AI in 2 simple sentences.")
print("\nAI Response:\n", response.content)
