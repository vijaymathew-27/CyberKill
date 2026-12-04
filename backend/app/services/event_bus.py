import asyncio
import json
from typing import Any


class EventBus:
    """In-memory async pub/sub broadcaster for Server-Sent Events (SSE)."""

    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue[str]] = set()

    def subscribe(self) -> asyncio.Queue[str]:
        queue: asyncio.Queue[str] = asyncio.Queue(maxsize=100)
        self._subscribers.add(queue)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[str]) -> None:
        self._subscribers.discard(queue)

    async def publish(self, event_name: str, payload: dict[str, Any]) -> None:
        data = f"event: {event_name}\ndata: {json.dumps(payload, default=str)}\n\n"
        dead: list[asyncio.Queue[str]] = []
        for queue in self._subscribers:
            try:
                queue.put_nowait(data)
            except asyncio.QueueFull:
                dead.append(queue)
        for q in dead:
            self._subscribers.discard(q)


_event_bus = EventBus()


def get_event_bus() -> EventBus:
    return _event_bus
