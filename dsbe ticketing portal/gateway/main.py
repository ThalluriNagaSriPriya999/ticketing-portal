from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import httpx
import os


load_dotenv()


app = FastAPI(
    title="Support Desk API Gateway",
    description="FastAPI Gateway for Customer Support Ticketing Portal",
    version="1.0"
)


BACKEND_URL = os.getenv("BACKEND_URL")


# Allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.get("/")
def home():

    return {
        "message":"Support Desk API Gateway Running",
        "backend":BACKEND_URL
    }



# ==========================
# AUTH ROUTES
# ==========================


@app.post("/api/auth/signup")
async def signup(user:dict):

    try:

        async with httpx.AsyncClient() as client:

            response = await client.post(
                f"{BACKEND_URL}/api/auth/signup",
                json=user
            )


            return response.json()


    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail="Backend server unavailable"
        )



@app.post("/api/auth/login")
async def login(credentials:dict):

    try:

        async with httpx.AsyncClient() as client:

            response = await client.post(
                f"{BACKEND_URL}/api/auth/login",
                json=credentials
            )


            return response.json()


    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Backend server unavailable"
        )



# ==========================
# GENERIC TICKET ROUTES
# ==========================


@app.get("/api/tickets")
async def get_tickets():

    try:

        async with httpx.AsyncClient() as client:

            response = await client.get(
                f"{BACKEND_URL}/api/tickets"
            )

            return response.json()


    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to connect with backend"
        )



@app.post("/api/tickets")
async def create_ticket(ticket:dict):

    try:

        async with httpx.AsyncClient() as client:

            response = await client.post(
                f"{BACKEND_URL}/api/tickets",
                json=ticket
            )

            return response.json()


    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to create ticket"
        )
