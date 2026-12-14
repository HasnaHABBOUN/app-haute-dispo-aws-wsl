variable "region" {
  type    = string
  default = "eu-west-3"
}

variable "project" {
  type    = string
  default = "gestion-dossiers"
}

variable "vpc_cidr" {
  type    = string
  default = "10.0.0.0/16"
}

variable "my_ip_cidr" {
  type        = string
  description = "Votre IP publique au format x.x.x.x/32 (acces SSH au bastion)"
}

variable "public_key" {
  type        = string
  description = "Contenu de la cle publique SSH (fichier .pub)"
}

variable "repo_url" {
  type        = string
  description = "URL HTTPS du depot GitHub PUBLIC contenant le code (ex: https://github.com/user/gestion-dossiers.git)"
}

variable "instance_type" {
  type    = string
  default = "t3.micro"
}

variable "asg_min" {
  type    = number
  default = 2
}

variable "asg_max" {
  type    = number
  default = 4
}

variable "db_multi_az" {
  type    = bool
  default = true
}
