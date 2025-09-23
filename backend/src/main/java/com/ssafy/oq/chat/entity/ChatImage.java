package com.ssafy.oq.chat.entity;


import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Table(name = "chat_images")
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

    @Enumerated(EnumType.STRING)
    @Column(name = "image_type")
    private ImageType imageType;

    @Column(name = "set_number")
    private Integer setNumber;

    @Column(name = "clothing_type")
    private String clothingType;

    @Lob
    @Column(name = "image_data", columnDefinition = "LONGTEXT")
    private String imageData;
}
