declare
    VER varchar2(2000):=?;
begin
    delete iftb_saga_info;
    insert into iftb_saga_info(app_version,install_date)
    values (VER,sysdate);
    commit;
end