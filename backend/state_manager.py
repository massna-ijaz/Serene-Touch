# Local in-memory chat storage / state manager

chat_store: dict[str, list[dict[str, str]]] = {}


def get_history(session_id: str) -> list[dict[str, str]]:
    """Returns the list of messages for a session_id, or an empty list if not found."""
    return chat_store.get(session_id, [])


def add_message(session_id: str, role: str, content: str) -> None:
    """Appends a new message to the session's message list."""
    if session_id not in chat_store:
        chat_store[session_id] = []
    chat_store[session_id].append({"role": role, "content": content})


def clear_history(session_id: str) -> None:
    """Clears all messages for a session_id."""
    chat_store[session_id] = []
