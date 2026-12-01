declare
procedure pr_get_lock(p_endpoint in varchar2, p_num_locked out number)
is
begin
    delete iftb_saga_lock where endpoint_name = p_endpoint and lock_time < sysdate-5/24/60;
    insert into iftb_saga_lock(endpoint_name,lock_time) values (p_endpoint,systimestamp);
    p_num_locked := 1;
    commit;
exception
    when dup_val_on_index
    then
        p_num_locked := 0;
end;
begin
    pr_get_lock(?,?);
end