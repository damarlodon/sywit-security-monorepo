from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Notification, User
from ..schemas import MarkNotificationsReadRequest
from ..security import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("")
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notifs = (
        db.query(Notification)
        .filter(
            or_(
                Notification.user_id.is_(None),
                Notification.user_id == current_user.id,
            )
        )
        .order_by(Notification.created_at.desc())
        .limit(20)
        .all()
    )
    unread_count = len([n for n in notifs if not n.is_read])
    return {
        "unread_count": unread_count,
        "items": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifs
        ],
    }


@router.patch("/read")
def mark_notifications_read(
    payload: MarkNotificationsReadRequest = MarkNotificationsReadRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Notification).filter(
        or_(
            Notification.user_id.is_(None),
            Notification.user_id == current_user.id,
        )
    )
    if payload.notification_id:
        query = query.filter(Notification.id == payload.notification_id)
    updated = query.update({"is_read": True}, synchronize_session=False)
    db.commit()
    return {"updated": updated}
