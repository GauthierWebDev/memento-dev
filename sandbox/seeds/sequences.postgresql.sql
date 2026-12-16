-- Les données sont insérées avec des identifiants explicites : on recale les séquences d'identité
-- pour que le prochain INSERT sans identifiant reprenne après le plus grand (MariaDB le fait seul).
SELECT setval(pg_get_serial_sequence('branch', 'id_branch'), (SELECT MAX(id_branch) FROM branch));
SELECT setval(pg_get_serial_sequence('customer', 'id_customer'), (SELECT MAX(id_customer) FROM customer));
SELECT setval(pg_get_serial_sequence('account', 'id_account'), (SELECT MAX(id_account) FROM account));
