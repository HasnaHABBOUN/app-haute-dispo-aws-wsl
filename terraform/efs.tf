resource "aws_efs_file_system" "main" {
  creation_token = "${var.project}-efs"
  encrypted      = true
  tags           = { Name = "${var.project}-efs" }
}

resource "aws_efs_mount_target" "main" {
  count           = 2
  file_system_id  = aws_efs_file_system.main.id
  subnet_id       = aws_subnet.private[count.index].id
  security_groups = [aws_security_group.efs.id]
}
