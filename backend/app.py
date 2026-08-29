import urllib.parse
import pyodbc

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from sqlalchemy import create_engine, text

# Initialize Gemini Client (Uses GEMINI_API_KEY environment variable or pass api_key="...")
client = genai.Client()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def create_dynamic_engine(conn: dict):
    try:
        server = conn.get("server", r"(localdb)\MSSQLLocalDB")
        database = conn.get("database")

        if not database:
            raise ValueError("The 'database' field is required.")

        params = urllib.parse.quote_plus(
            f"DRIVER={{ODBC Driver 18 for SQL Server}};"
            f"SERVER={server};"
            f"DATABASE={database};"
            f"Trusted_Connection=yes;"
            f"TrustServerCertificate=yes;"
        )

        db_url = f"mssql+pyodbc:///?odbc_connect={params}"

        print("Connecting to:", server)
        print("Database:", database)

        return create_engine(db_url)

    except Exception as e:
        raise ValueError(f"Invalid SQL Server connection: {e}")

@app.get("/")
def read_root():
    return {"status": "TalkToDB API is running"}

@app.get("/test-db")
def test_db():
    try:
        engine = create_dynamic_engine({
            "server": r"(localdb)\MSSQLLocalDB",
            "database": "ecommerce"
        })

        with engine.connect() as conn:
            result = conn.execute(
                text("SELECT TOP 10 * FROM users")
            )

            rows = [dict(row._mapping) for row in result]

            return {
                "success": True,
                "data": rows
            }

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.post("/query")
async def query_db(request: Request):
    body = await request.json()
    prompt = body.get("prompt", "")
    conn_info = body.get("connection", {})

    if not prompt or not conn_info:
        return {"error": "Prompt or DB connection details missing."}

    try:
        engine = create_dynamic_engine(conn_info)

        # 1. Ask Gemini 3.6 Flash to extract table names
        table_names_resp = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="Extract only the T-SQL / SQL Server table names referenced or implied in the prompt. Return them as a comma-separated list without markdown, code blocks, or explanations."
            ),
        )

        tables = [
            t.strip() for t in table_names_resp.text.split(",") if t.strip()
        ]

        # 2. Extract schema information from SQL Server
        schema_parts = []
        with engine.begin() as conn:
            for table in tables:
                try:
                    query = text(
                        f"SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}'"
                    )
                    rows = conn.execute(query).fetchall()
                    if rows:
                        columns = [f"{row[0]} {row[1]}" for row in rows]
                        schema_parts.append(f"{table}({', '.join(columns)})")
                except Exception as e:
                    return {"error": f"Schema error for '{table}': {e}"}

        schema = "\n".join(schema_parts)

        # 3. Generate T-SQL Query using Gemini 3.6 Flash
        sql_system_prompt = f"""You are a Microsoft SQL Server (T-SQL) expert.
Use the schema below to write a valid T-SQL query matching the user's prompt.

{schema}

Return strictly the raw T-SQL query. Do not wrap it in markdown code fences or backticks.
"""

        sql_response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=sql_system_prompt,
                thinking_config=types.ThinkingConfig(
                    thinking_level=types.ThinkingLevel.LOW
                ),
            ),
        )

        sql = (
            sql_response.text.strip()
            .removeprefix("```sql")
            .removeprefix("```")
            .removesuffix("```")
            .strip()
        )

        # 4. Execute query against LocalDB / SQL Server
        with engine.begin() as conn:
            result = conn.execute(text(sql))
            if sql.lower().startswith("select"):
                rows = [dict(row._mapping) for row in result]
                return {"sql": sql, "data": rows}
            else:
                return {
                    "sql": sql,
                    "message": f"{result.rowcount} rows affected.",
                }

    except Exception as e:
        return {"error": f"Server error: {e}"}

# uvicorn
# app: app - -reload
#
# app: app
# ↑   ↑
# │   └── FastAPI
# object
# └────── app.py