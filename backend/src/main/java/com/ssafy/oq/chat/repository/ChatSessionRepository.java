package com.ssafy.oq.chat.repository;

import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatSessionRepository extends JpaRepository<ChatSession, Integer> {
    List<ChatSession> findAllByUser(User user);

    ChatSession findByChatSessionId(Integer chatSessionId);
}
