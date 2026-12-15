import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .routers import auth, chat, client, notifications, owner, public, trainer
from .seed import seed_database

load_dotenv()

CLIENT_ORIGIN = os.getenv("CLIENT_ORIGIN", "http://localhost:5173")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_database()
    yield


app = FastAPI(
    title="FitClub Platform API",
    version="1.0.0",
    description="Multi-role Gym Platform & Portal API (FastAPI + SQLAlchemy)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[CLIENT_ORIGIN, "http://localhost:4173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": exc.detail})


app.include_router(public.router)
app.include_router(auth.router)
app.include_router(client.router)
app.include_router(notifications.router)
app.include_router(trainer.router)
app.include_router(owner.router)
app.include_router(chat.router)
