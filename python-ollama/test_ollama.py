import ollama

response = ollama.chat(
    model="llama3.1:latest",
    messages=[
        {
            "role": "user",
            "content": "What is preventive maintenance? Explain in two sentences."
        }
    ]
)

print(response["message"]["content"])
