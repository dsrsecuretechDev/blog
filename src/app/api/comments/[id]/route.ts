import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { content } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: "Comment text is required." }, { status: 400 });
    }

    // Locate comment
    const comment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      return NextResponse.json({ error: "Comment not found." }, { status: 404 });
    }

    // Check ownership
    if (comment.authorId !== payload.userId) {
      return NextResponse.json({ error: "Forbidden. You do not own this comment." }, { status: 403 });
    }

    const updatedComment = await prisma.comment.update({
      where: { id },
      data: { content },
    });

    return NextResponse.json({
      message: "Comment edited successfully.",
      comment: updatedComment,
    });
  } catch (error) {
    console.error("❌ Comment PUT API Error:", error);
    return NextResponse.json(
      { error: "Internal server error editing comment." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = params;

    const comment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      return NextResponse.json({ error: "Comment not found." }, { status: 404 });
    }

    // Verify ownership or ADMIN status
    if (comment.authorId !== payload.userId && payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Access denied." }, { status: 403 });
    }

    await prisma.comment.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Comment deleted successfully.",
    });
  } catch (error) {
    console.error("❌ Comment DELETE API Error:", error);
    return NextResponse.json(
      { error: "Internal server error deleting comment." },
      { status: 500 }
    );
  }
}
