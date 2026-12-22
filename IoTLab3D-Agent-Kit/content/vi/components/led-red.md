# LED đỏ

LED là điốt phát sáng. Nó có hai chân. Trên mô hình, A là anode và K là cathode. Trong bài này dòng điện quy ước đi từ đầu ra GPIO qua điện trở, vào A và ra K để về GND. Điện trở hạn chế dòng điện qua LED.

## Vì sao dùng điện trở 330 Ω trong bài này?

Giả sử đầu ra ở mức cao là 3,3 V và LED đỏ có điện áp thuận 2,0 V. Điện áp trên điện trở xấp xỉ 1,3 V. Theo định luật Ohm, dòng điện ước tính là 1,3 / 330 ≈ 0,00394 A, tức khoảng 3,9 mA. Đây là ví dụ tính gần đúng. Điện áp thuận và dòng cho phép phụ thuộc mã linh kiện, điều kiện vận hành và khả năng cấp dòng của chân điều khiển.

## Thử suy luận

Nếu thay 330 Ω bằng 1 kΩ trong cùng mô hình, dòng điện còn khoảng 1,3 mA. Đèn thường sẽ mờ hơn. Nếu thay đổi thời gian chờ trong chương trình, đại lượng thay đổi trực tiếp là thời gian sáng và tắt.
