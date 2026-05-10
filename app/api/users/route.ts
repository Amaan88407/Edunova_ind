import { NextResponse } from "next/server"

const mockUsers = [
  {
    id: "1",
    name: "Parent User",
    email: "parent@example.com",
    phone: "9876543210",
    city: "Delhi",
    role: "parent" as const,
    isVerified: true,
    joinedDate: "2025-06-15T10:00:00Z",
  },
  {
    id: "2",
    name: "Teacher User",
    email: "teacher@example.com",
    phone: "9876543211",
    city: "Mumbai",
    role: "teacher" as const,
    isVerified: true,
    joinedDate: "2025-05-20T10:00:00Z",
  },
]

export async function GET() {
  return NextResponse.json({ users: mockUsers, total: mockUsers.length })
}

export async function POST(request: Request) {
  const body = await request.json()

  if (!body.name || !body.email || !body.role) {
    return NextResponse.json(
      { error: "Name, email, and role are required" },
      { status: 400 }
    )
  }

  const newUser = {
    id: Date.now().toString(),
    ...body,
    isVerified: false,
    joinedDate: new Date().toISOString(),
  }

  return NextResponse.json({ user: newUser, message: "User created successfully" }, { status: 201 })
}
