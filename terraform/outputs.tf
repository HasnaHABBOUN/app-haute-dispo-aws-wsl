output "site_url" {
  value = "https://${aws_cloudfront_distribution.main.domain_name}"
}

output "alb_dns" {
  value = aws_lb.main.dns_name
}

output "bastion_public_ip" {
  value = aws_eip.bastion.public_ip
}

output "rds_endpoint" {
  value = aws_db_instance.main.address
}

output "frontend_bucket" {
  value = aws_s3_bucket.frontend.id
}

output "cloudfront_id" {
  value = aws_cloudfront_distribution.main.id
}

output "asg_name" {
  value = aws_autoscaling_group.app.name
}

output "db_password" {
  value     = random_password.db.result
  sensitive = true
}
