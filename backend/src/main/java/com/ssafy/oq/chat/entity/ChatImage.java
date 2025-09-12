package com.ssafy.oq.chat.entity;


import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.NoArgsConstructor;

@Entity
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ChatImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int chatImageId;

    @ManyToOne
    @JoinColumn(name = "message_id")
    private ChatMessage chatMessage;

    @ManyToOne
    @JoinColumn(name = "closet_id")
    private UserCloset userCloset;

    @Column(name =  "image_type")
    private ImageType imageType;
}
