package com.ssafy.oq.chat.repository;

import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Integer> {


    List<ChatMessage> findAllByChatSession(ChatSession chatSession);

    List<ChatMessage> findByChatSessionOrderByCreatedAtDesc(ChatSession chatSession);
}
