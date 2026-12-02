package com.innfinder.backend.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewRequestDTO {

    @NotNull(message = "Điểm đánh giá không được để trống")
    @Min(value = 1, message = "Điểm đánh giá tối thiểu là 1")
    @Max(value = 5, message = "Điểm đánh giá tối đa là 5")
    private Integer diem;

    @NotBlank(message = "Nội dung đánh giá không được để trống")
    @Size(min = 10, max = 500, message = "Nội dung đánh giá phải từ 10 đến 500 ký tự")
    private String noiDung;
}
